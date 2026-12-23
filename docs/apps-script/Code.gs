/**
 * DYNAMO MES — Ultra-Low-Latency Google Apps Script Gateway (Code.gs)
 * Scale target: 32,000 – 50,000+ rows × 36 columns.
 *
 * Deployment settings:
 * - Execute as: Me
 * - Who has access: Anyone
 *
 * Optional Script Properties:
 * - DYNAMO_SHEET_NAME: Exact sheet tab name (auto-detects `id_nhiet_qt` / `ID_Key` tab if omitted)
 * - DYNAMO_DRIVE_FOLDER_ID: Target Google Drive folder ID for attachments (auto-creates `DYNAMO_QT_ATTACHMENTS` if omitted)
 */

var CACHE_TTL_SEC = 21600; // 6 hours max in GAS CacheService
var NUM_SHARDS = 32;       // 32 buckets keep each bucket ~20-32KB at 50k rows (< 100KB CacheService cap)
var DELTAS_CAP = 200;
var DRIVE_FOLDER_NAME = 'DYNAMO_QT_ATTACHMENTS';

// 7 Immutable Master Columns (strictly read-only from webapp writes)
var IMMUTABLE_COLS = {
  ma_hang: true,
  ngay_tao: true,
  quoc_gia: true,
  phong_sx: true,
  doi_tuong_hang: true,
  id_ma_hang: true,
  cty_qt: true
};

// Internal app alias -> canonical Sheet header name (lowercased)
var FIELD_ALIASES = {
  ID_Key: 'id_nhiet_qt',
  id_nhiet_qt: 'id_nhiet_qt',
  So_DatHang: 'so_dat_hang',
  so_dat_hang: 'so_dat_hang',
  Kich_Thuoc_SP: 'kich_thuoc_sp',
  kich_thuoc_sp: 'kich_thuoc_sp',
  kg_Lot: 'kg_lot',
  kg_lot: 'kg_lot',
  ngay_gui_QT: 'ngay_gui_qt',
  ngay_gui_qt: 'ngay_gui_qt',
  ghi_chu: 'ghi_chu_khi_gui',
  ghi_chu_khi_gui: 'ghi_chu_khi_gui',
  cty_QT: 'cty_qt',
  cty_qt: 'cty_qt',
  TrangThai: 'trang_thai',
  trang_thai: 'trang_thai',
  ngay_nhan_QT: 'ncc_ngay_tra_qt',
  ngay_nhan: 'ngay_nhan'
};

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function fnv1aBucket_(key) {
  var hash = 2166136261;
  var s = String(key);
  for (var i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }
  var idx = (hash >>> 0) & (NUM_SHARDS - 1);
  return 'idx_' + (idx < 10 ? '0' + idx : String(idx));
}

function getTargetSheet_() {
  var props = PropertiesService.getScriptProperties();
  var configured = props.getProperty('DYNAMO_SHEET_NAME');
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (configured) {
    var named = ss.getSheetByName(configured);
    if (named) return named;
  }
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    var sh = sheets[i];
    var lastCol = sh.getLastColumn();
    if (lastCol < 1) continue;
    var headers = sh.getRange(1, 1, 1, lastCol).getValues()[0];
    for (var c = 0; c < headers.length; c++) {
      var h = String(headers[c] || '').trim().toLowerCase();
      if (h === 'id_nhiet_qt' || h === 'id_key') {
        return sh;
      }
    }
  }
  return ss.getActiveSheet();
}

function getColumnMap_(sheet, cache) {
  var cached = cache.get('dynamo_col_map_v1');
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch (e) {}
  }
  var lastCol = sheet.getLastColumn();
  if (lastCol < 1) throw new Error('Empty sheet headers');
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var colMap = {};
  for (var c = 0; c < headers.length; c++) {
    var raw = String(headers[c] || '').trim();
    if (!raw) continue;
    colMap[raw.toLowerCase()] = c + 1; // 1-based column index
  }
  cache.put('dynamo_col_map_v1', JSON.stringify(colMap), CACHE_TTL_SEC);
  return colMap;
}

function resolveColumnIndex_(colMap, fieldKey) {
  var raw = String(fieldKey || '').trim();
  if (!raw) return 0;
  var canonical = FIELD_ALIASES[raw] || raw.toLowerCase();
  if (IMMUTABLE_COLS[canonical]) return 0;
  if (colMap[canonical]) return colMap[canonical];
  if (colMap[raw.toLowerCase()]) return colMap[raw.toLowerCase()];
  // Fallback for ngay_nhan_QT -> ngay_nhan if ncc_ngay_tra_qt is absent
  if (raw === 'ngay_nhan_QT' && colMap['ngay_nhan']) return colMap['ngay_nhan'];
  return 0;
}

function rebuildShardedIndex_(sheet, idCol, cache) {
  var lastRow = sheet.getLastRow();
  var buckets = {};
  for (var b = 0; b < NUM_SHARDS; b++) {
    buckets['idx_' + (b < 10 ? '0' + b : String(b))] = {};
  }
  if (lastRow >= 2) {
    // Read ONLY the single ID column (fast even at 50,000 rows)
    var idValues = sheet.getRange(2, idCol, lastRow - 1, 1).getValues();
    for (var i = 0; i < idValues.length; i++) {
      var id = String(idValues[i][0] || '').trim();
      if (!id) continue;
      var bucketKey = fnv1aBucket_(id);
      buckets[bucketKey][id] = i + 2; // 1-based sheet row
    }
  }
  var toPut = {};
  for (var k in buckets) {
    if (Object.prototype.hasOwnProperty.call(buckets, k)) {
      toPut[k] = JSON.stringify(buckets[k]);
    }
  }
  cache.putAll(toPut, CACHE_TTL_SEC);
  return buckets;
}

function lookupRowNumbers_(sheet, idCol, idKeys, cache) {
  var neededBuckets = {};
  var bucketList = [];
  for (var i = 0; i < idKeys.length; i++) {
    var bk = fnv1aBucket_(idKeys[i]);
    if (!neededBuckets[bk]) {
      neededBuckets[bk] = true;
      bucketList.push(bk);
    }
  }

  var rawMap = bucketList.length > 0 ? cache.getAll(bucketList) : {};
  var parsedBuckets = {};
  var hasMiss = false;

  for (var j = 0; j < bucketList.length; j++) {
    var bKey = bucketList[j];
    if (!rawMap[bKey]) {
      hasMiss = true;
      break;
    }
    try {
      parsedBuckets[bKey] = JSON.parse(rawMap[bKey]);
    } catch (e) {
      hasMiss = true;
      break;
    }
  }

  if (!hasMiss) {
    for (var k = 0; k < idKeys.length; k++) {
      var id = idKeys[k];
      var b = fnv1aBucket_(id);
      if (!parsedBuckets[b] || !parsedBuckets[b][id]) {
        hasMiss = true;
        break;
      }
    }
  }

  if (hasMiss) {
    parsedBuckets = rebuildShardedIndex_(sheet, idCol, cache);
  }

  var result = {};
  for (var m = 0; m < idKeys.length; m++) {
    var targetId = idKeys[m];
    var targetBucket = fnv1aBucket_(targetId);
    result[targetId] = (parsedBuckets[targetBucket] && parsedBuckets[targetBucket][targetId]) || 0;
  }
  return result;
}

function colNumberToA1_(col) {
  var letter = '';
  while (col > 0) {
    var temp = (col - 1) % 26;
    letter = String.fromCharCode(temp + 65) + letter;
    col = Math.floor((col - temp - 1) / 26);
  }
  return letter;
}

function getVersion_(cache, props) {
  var cached = cache.get('dynamo_ver');
  if (cached) {
    var n = Number(cached);
    if (!isNaN(n) && n > 0) return n;
  }
  var stored = Number(props.getProperty('DYNAMO_VERSION') || '1');
  if (isNaN(stored) || stored < 1) stored = 1;
  cache.put('dynamo_ver', String(stored), CACHE_TTL_SEC);
  return stored;
}

function appendDeltasAndBumpVersion_(deltaEntries, cache, props) {
  var current = Number(props.getProperty('DYNAMO_VERSION') || '1');
  if (isNaN(current) || current < 1) current = 1;
  var nextVer = current + 1;
  props.setProperty('DYNAMO_VERSION', String(nextVer));
  cache.put('dynamo_ver', String(nextVer), CACHE_TTL_SEC);

  var deltas = [];
  var raw = cache.get('dynamo_deltas');
  if (raw) {
    try {
      deltas = JSON.parse(raw);
      if (!Array.isArray(deltas)) deltas = [];
    } catch (e) {
      deltas = [];
    }
  }
  for (var i = 0; i < deltaEntries.length; i++) {
    var entry = deltaEntries[i];
    deltas.push({
      id: entry.id,
      patch: entry.patch,
      version: nextVer,
      timestamp: entry.timestamp,
      user: entry.user || ''
    });
  }
  if (deltas.length > DELTAS_CAP) {
    deltas = deltas.slice(deltas.length - DELTAS_CAP);
  }
  cache.put('dynamo_deltas', JSON.stringify(deltas), CACHE_TTL_SEC);
  return nextVer;
}

function handleBatchUpdateLots_(items, user, timestamp) {
  var t0 = Date.now();
  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, error: 'Empty items array' };
  }

  var cache = CacheService.getScriptCache();
  var props = PropertiesService.getScriptProperties();
  var sheet = getTargetSheet_();
  var colMap = getColumnMap_(sheet, cache);
  var idCol = colMap['id_nhiet_qt'] || colMap['id_key'];
  if (!idCol) {
    return { ok: false, error: 'Missing primary key column id_nhiet_qt / ID_Key' };
  }

  var idKeys = [];
  for (var i = 0; i < items.length; i++) {
    var k = String(items[i].ID_Key || items[i].id_nhiet_qt || '').trim();
    if (k) idKeys.push(k);
  }
  if (idKeys.length === 0) {
    return { ok: false, error: 'No valid ID_Key provided' };
  }

  // O(1) sharded index lookup outside lock; rebuilds only on cache miss
  var rowMap = lookupRowNumbers_(sheet, idCol, idKeys, cache);

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheetName = sheet.getName();
    var valueRanges = [];
    var cellUpdates = []; // fallback for SpreadsheetApp contiguous writes
    var updated = 0;
    var notFound = [];
    var deltaEntries = [];
    var ts = timestamp || new Date().toISOString();

    for (var j = 0; j < items.length; j++) {
      var item = items[j];
      var idKey = String(item.ID_Key || item.id_nhiet_qt || '').trim();
      if (!idKey) continue;
      var rowNum = rowMap[idKey] || 0;
      if (!rowNum) {
        notFound.push(idKey);
        continue;
      }

      var updates = item.updates || {};
      var rowCols = [];
      var appliedPatch = {};

      for (var fieldKey in updates) {
        if (!Object.prototype.hasOwnProperty.call(updates, fieldKey)) continue;
        var colIdx = resolveColumnIndex_(colMap, fieldKey);
        if (!colIdx) continue;
        var val = updates[fieldKey];
        if (val === undefined || val === null) val = '';
        rowCols.push({ col: colIdx, val: val });
        appliedPatch[fieldKey] = val;
      }

      if (rowCols.length === 0) continue;

      rowCols.sort(function (a, b) { return a.col - b.col; });

      // Group contiguous columns on the same row into minimal ranges
      var gStart = rowCols[0].col;
      var gVals = [rowCols[0].val];
      for (var c = 1; c < rowCols.length; c++) {
        if (rowCols[c].col === rowCols[c - 1].col + 1) {
          gVals.push(rowCols[c].val);
        } else {
          var rangeA1 = sheetName + '!' + colNumberToA1_(gStart) + rowNum + ':' + colNumberToA1_(gStart + gVals.length - 1) + rowNum;
          valueRanges.push({ range: rangeA1, values: [gVals] });
          cellUpdates.push({ row: rowNum, startCol: gStart, vals: gVals });
          gStart = rowCols[c].col;
          gVals = [rowCols[c].val];
        }
      }
      var lastA1 = sheetName + '!' + colNumberToA1_(gStart) + rowNum + ':' + colNumberToA1_(gStart + gVals.length - 1) + rowNum;
      valueRanges.push({ range: lastA1, values: [gVals] });
      cellUpdates.push({ row: rowNum, startCol: gStart, vals: gVals });

      updated++;
      deltaEntries.push({ id: idKey, patch: appliedPatch, timestamp: ts, user: user || '' });
    }

    if (valueRanges.length > 0) {
      var usedAdvanced = false;
      if (typeof Sheets !== 'undefined' && Sheets.Spreadsheets && Sheets.Spreadsheets.Values) {
        try {
          Sheets.Spreadsheets.Values.batchUpdate(
            { valueInputOption: 'USER_ENTERED', data: valueRanges },
            sheet.getParent().getId()
          );
          usedAdvanced = true;
        } catch (advErr) {
          usedAdvanced = false;
        }
      }
      if (!usedAdvanced) {
        for (var u = 0; u < cellUpdates.length; u++) {
          var cu = cellUpdates[u];
          sheet.getRange(cu.row, cu.startCol, 1, cu.vals.length).setValues([cu.vals]);
        }
        SpreadsheetApp.flush();
      }
    }

    var newVersion = deltaEntries.length > 0
      ? appendDeltasAndBumpVersion_(deltaEntries, cache, props)
      : getVersion_(cache, props);

    return {
      ok: true,
      version: newVersion,
      updated: updated,
      notFound: notFound,
      elapsedMs: Date.now() - t0
    };
  } finally {
    lock.releaseLock();
  }
}

function getOrCreateDriveFolder_() {
  var props = PropertiesService.getScriptProperties();
  var folderId = props.getProperty('DYNAMO_DRIVE_FOLDER_ID');
  if (folderId) {
    try {
      return DriveApp.getFolderById(folderId);
    } catch (e) {}
  }
  var folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(DRIVE_FOLDER_NAME);
  props.setProperty('DYNAMO_DRIVE_FOLDER_ID', folder.getId());
  return folder;
}

function handleUploadAttachment_(data) {
  var fileName = String(data.fileName || ('attachment_' + Date.now())).trim();
  var mimeType = String(data.mimeType || 'application/octet-stream').trim();
  var rawBase64 = String(data.base64Data || '').trim();
  if (!rawBase64) {
    return { ok: false, error: 'Missing base64Data' };
  }
  var commaIdx = rawBase64.indexOf(',');
  var cleanBase64 = commaIdx !== -1 ? rawBase64.slice(commaIdx + 1) : rawBase64;
  var bytes = Utilities.base64Decode(cleanBase64);
  var blob = Utilities.newBlob(bytes, mimeType, fileName);

  var folder = getOrCreateDriveFolder_();
  var file = folder.createFile(blob);
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {
    // Domain policies may restrict public sharing; internal org users still retain access
  }

  var fileId = file.getId();
  return {
    ok: true,
    fileId: fileId,
    name: file.getName(),
    url: 'https://drive.google.com/file/d/' + fileId + '/view'
  };
}

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : 'checkVersion';
  var cache = CacheService.getScriptCache();
  var props = PropertiesService.getScriptProperties();
  var version = getVersion_(cache, props);

  if (action === 'checkVersion') {
    return jsonResponse_({ ok: true, version: version, timestamp: new Date().toISOString() });
  }

  if (action === 'getDeltas') {
    var since = Number((e && e.parameter && e.parameter.since) || 0);
    var raw = cache.get('dynamo_deltas');
    var deltas = [];
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (var i = 0; i < parsed.length; i++) {
            if (parsed[i] && Number(parsed[i].version) > since) {
              deltas.push(parsed[i]);
            }
          }
        }
      } catch (err) {}
    }
    return jsonResponse_({ ok: true, version: version, deltas: deltas });
  }

  return jsonResponse_({ ok: true, version: version });
}

function doPost(e) {
  try {
    var body = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var data = JSON.parse(body);
    var action = String(data.action || '');

    if (action === 'ping') {
      var cache = CacheService.getScriptCache();
      var props = PropertiesService.getScriptProperties();
      var sheet = getTargetSheet_();
      return jsonResponse_({
        ok: true,
        message: 'Kết nối Google Apps Script O(1) Gateway thành công',
        version: getVersion_(cache, props),
        sheetName: sheet.getName(),
        rowCount: Math.max(0, sheet.getLastRow() - 1),
        timestamp: new Date().toISOString()
      });
    }

    if (action === 'updateLot') {
      var singleRes = handleBatchUpdateLots_(
        [{ ID_Key: data.ID_Key, cty_QT: data.cty_QT, updates: data.updates || {} }],
        data.user,
        data.timestamp
      );
      return jsonResponse_(singleRes);
    }

    if (action === 'batchUpdateLots') {
      var batchRes = handleBatchUpdateLots_(data.items || [], data.user, data.timestamp);
      return jsonResponse_(batchRes);
    }

    if (action === 'uploadAttachment') {
      var uploadRes = handleUploadAttachment_(data);
      return jsonResponse_(uploadRes);
    }

    return jsonResponse_({ ok: false, error: 'Unsupported action: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

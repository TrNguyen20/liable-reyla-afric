import { useMemo } from 'react';
import { parseFlexibleDate, type QTItem, type Workshop } from '@/lib/dynamo-data';
import { isMaterialEquivalent } from '@/lib/materials-data';
import {
  hasValidDue,
  isDone,
  isDueSoon,
  isOpen,
  isOverdue,
  logisticsOf,
  qcOf,
} from '@/lib/dynamo-rules';
import type { SortDirection, SortField, TableFilterState } from '@/components/tracking/column-specs';

export const VENDOR_STATUS_OPTIONS = ['WAIT', 'HEAT', 'TRANSIT', 'DONE'] as const;
export type VendorStatus = (typeof VENDOR_STATUS_OPTIONS)[number];

export const VENDOR_QC_VERDICT_OPTIONS = ['PASS', 'FAIL', 'UNSET'] as const;
export type VendorQcVerdict = (typeof VENDOR_QC_VERDICT_OPTIONS)[number];

export function normalizeVendorQcVerdict(raw?: string | null): VendorQcVerdict {
  const normalized = String(raw ?? '').trim().toUpperCase();
  if (normalized === 'PASS') return 'PASS';
  if (normalized === 'FAIL') return 'FAIL';
  return 'UNSET';
}

export function normalizeVendorStatus(raw?: string | null): VendorStatus {
  const normalized = String(raw ?? '').trim().toUpperCase();
  if (normalized === 'HEAT') return 'HEAT';
  if (normalized === 'TRANSIT') return 'TRANSIT';
  if (normalized === 'DONE') return 'DONE';
  return 'WAIT';
}

export interface UseTrackingFiltersParams {
  all: QTItem[];
  filters: TableFilterState;
  sortCol: SortField;
  sortDir: SortDirection;
  failedIds: Set<string>;
  deferredGlobalSearch: string;
}

export function useTrackingFilters({
  all,
  filters,
  sortCol,
  sortDir,
  failedIds,
  deferredGlobalSearch,
}: UseTrackingFiltersParams) {
  const allMaterials = useMemo(() => {
    const set = new Set<string>();
    all.forEach((i) => {
      if (i.vat_lieu && i.vat_lieu !== '—') set.add(i.vat_lieu);
    });
    return Array.from(set).sort();
  }, [all]);

  const allVendors = useMemo(() => {
    const set = new Set<string>();
    all.forEach((i) => {
      if (i.cty_QT) set.add(String(i.cty_QT));
    });
    return Array.from(set).sort();
  }, [all]);

  const workshops = useMemo(() => [...new Set(all.map((i) => i.phong_sx))].sort(), [all]);
  const countriesList = useMemo(() => [...new Set(all.map((i) => i.quoc_gia || 'Vietnam'))].sort(), [all]);
  const targetItemsList = useMemo(() => [...new Set(all.map((i) => i.doi_tuong_hang || '—'))].sort(), [all]);
  const sheetStatusesList = useMemo(() => [...new Set(all.map((i) => i.trang_thai || i.TrangThai))].sort(), [all]);
  const vendorStatusesList = useMemo(() => [...VENDOR_STATUS_OPTIONS], []);
  const vendorQcVerdictsList = useMemo(() => [...VENDOR_QC_VERDICT_OPTIONS], []);

  // Single-pass O(N) aggregation across 25,000+ items
  const counts = useMemo(() => {
    const ws: Record<string, number> = {};
    const mat: Record<string, number> = {};
    const ven: Record<string, number> = {};
    const log: Record<string, number> = {};
    const qc: Record<string, number> = {};
    const country: Record<string, number> = {};
    const targetItem: Record<string, number> = {};
    const sheetStatus: Record<string, number> = {};
    const vendorQc: Record<string, number> = {};
    const vendorStatus: Record<string, number> = {};

    for (let i = 0; i < all.length; i++) {
      const it = all[i];
      if (!it) continue;
      ws[it.phong_sx] = (ws[it.phong_sx] || 0) + 1;
      const v = String(it.cty_QT);
      ven[v] = (ven[v] || 0) + 1;
      const m = it.vat_lieu || '—';
      mat[m] = (mat[m] || 0) + 1;
      const l = logisticsOf(it);
      log[l] = (log[l] || 0) + 1;
      const q = qcOf(it);
      qc[q] = (qc[q] || 0) + 1;

      const c = it.quoc_gia || 'Vietnam';
      country[c] = (country[c] || 0) + 1;

      const tg = it.doi_tuong_hang || '—';
      targetItem[tg] = (targetItem[tg] || 0) + 1;

      const st = it.trang_thai || it.TrangThai;
      sheetStatus[st] = (sheetStatus[st] || 0) + 1;

      const vqc = normalizeVendorQcVerdict(it.ncc_ket_qua_qc);
      vendorQc[vqc] = (vendorQc[vqc] || 0) + 1;

      const vst = normalizeVendorStatus(it.ncc_tatus);
      vendorStatus[vst] = (vendorStatus[vst] || 0) + 1;
    }
    return { ws, mat, ven, log, qc, country, targetItem, sheetStatus, vendorQc, vendorStatus };
  }, [all]);

  const rows = useMemo(() => {
    return all
      .filter((row) => {
        if (deferredGlobalSearch.trim()) {
          const q = deferredGlobalSearch.trim().toLowerCase();
          const idx = row._searchIndex;
          const matches = idx
            ? idx.includes(q)
            : row.ID_Key.toLowerCase().includes(q) ||
              row.So_DatHang.toLowerCase().includes(q) ||
              row.ma_hang.toLowerCase().includes(q) ||
              (row.vat_lieu && row.vat_lieu.toLowerCase().includes(q)) ||
              (row.do_cung && row.do_cung.toLowerCase().includes(q)) ||
              String(row.cty_QT).toLowerCase().includes(q) ||
              row.phong_sx.toLowerCase().includes(q) ||
              row.TrangThai.toLowerCase().includes(q) ||
              qcOf(row).toLowerCase().includes(q) ||
              (row.ghi_chu && row.ghi_chu.toLowerCase().includes(q));
          if (!matches) return false;
        }

        if (filters.idKeySearch && !row.ID_Key.toLowerCase().includes(filters.idKeySearch.toLowerCase())) return false;
        if (filters.orderSearch && !row.So_DatHang.toLowerCase().includes(filters.orderSearch.toLowerCase())) return false;
        if (filters.workshops.length > 0 && !filters.workshops.includes(row.phong_sx as Workshop)) return false;
        if (filters.itemSearch && !row.ma_hang.toLowerCase().includes(filters.itemSearch.toLowerCase())) return false;
        if (filters.materials.length > 0) {
          const matches = filters.materials.some((m) => isMaterialEquivalent(row.vat_lieu, m));
          if (!matches) return false;
        }
        if (filters.missingHardnessOnly && row.do_cung && row.do_cung !== '—') return false;
        if (filters.hardnessSearch && !row.do_cung.toLowerCase().includes(filters.hardnessSearch.toLowerCase())) return false;
        if (filters.qtyMin && row.so_luong < Number(filters.qtyMin)) return false;
        if (filters.qtyMax && row.so_luong > Number(filters.qtyMax)) return false;
        if (filters.kgMin && row.kg_Lot < Number(filters.kgMin)) return false;
        if (filters.kgMax && row.kg_Lot > Number(filters.kgMax)) return false;
        if (filters.vendors.length > 0 && !filters.vendors.includes(String(row.cty_QT))) return false;
        if (filters.logistics.length > 0 && !filters.logistics.includes(logisticsOf(row))) return false;
        if (filters.qcStates.length > 0 && !filters.qcStates.includes(qcOf(row))) return false;
        if (filters.sendFrom && row.ngay_gui_QT < filters.sendFrom) return false;
        if (filters.sendTo && row.ngay_gui_QT > filters.sendTo) return false;

        const due = row.ncc_ngay_tra_qt || row.han_tra || '';
        if (filters.missingDueOnly && hasValidDue(row)) return false;
        if (filters.dueFrom && (!due || due < filters.dueFrom)) return false;
        if (filters.dueTo && (!due || due > filters.dueTo)) return false;

        if (filters.createdFrom && row.ngay_tao) {
          const d = parseFlexibleDate(row.ngay_tao);
          if (d && d < new Date(filters.createdFrom + 'T00:00:00')) return false;
        }
        if (filters.createdTo && row.ngay_tao) {
          const d = parseFlexibleDate(row.ngay_tao);
          if (d && d > new Date(filters.createdTo + 'T23:59:59')) return false;
        }
        if (filters.countries && filters.countries.length > 0 && !filters.countries.includes(row.quoc_gia || 'Vietnam')) return false;
        if (filters.targetItems && filters.targetItems.length > 0 && !filters.targetItems.includes(row.doi_tuong_hang || '—')) return false;
        if (filters.targetItemSearch && !(row.doi_tuong_hang ?? '').toLowerCase().includes(filters.targetItemSearch.toLowerCase())) return false;
        if (filters.sheetStatuses && filters.sheetStatuses.length > 0 && !filters.sheetStatuses.includes(row.trang_thai || row.TrangThai)) return false;
        if (filters.sheetStatusSearch && !(row.trang_thai ?? '').toLowerCase().includes(filters.sheetStatusSearch.toLowerCase())) return false;
        if (filters.vendorQcVerdicts && filters.vendorQcVerdicts.length > 0 && !filters.vendorQcVerdicts.includes(normalizeVendorQcVerdict(row.ncc_ket_qua_qc))) return false;
        if (filters.vendorStatuses && filters.vendorStatuses.length > 0 && !filters.vendorStatuses.includes(normalizeVendorStatus(row.ncc_tatus))) return false;
        if (filters.noteSearch && !(row.ghi_chu ?? '').toLowerCase().includes(filters.noteSearch.toLowerCase())) return false;
        if (filters.hasNoteOnly && !row.ghi_chu) return false;
        if (filters.overdueOnly && !isOverdue(row)) return false;
        if (filters.dueSoonOnly && !isDueSoon(row)) return false;
        if (filters.openOnly && !isOpen(row)) return false;
        if (filters.stockedOnly && !isDone(row)) return false;
        if (filters.noQcOnly && (!isDone(row) || qcOf(row) === 'Đạt')) return false;
        if (filters.syncFailedOnly && !failedIds.has(row.ID_Key)) return false;
        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        switch (sortCol) {
          case 'ID_Key':
            cmp = a.ID_Key.localeCompare(b.ID_Key);
            break;
          case 'So_DatHang':
          case 'so_dat_hang':
            cmp = a.So_DatHang.localeCompare(b.So_DatHang);
            break;
          case 'quoc_gia':
            cmp = (a.quoc_gia ?? 'Vietnam').localeCompare(b.quoc_gia ?? 'Vietnam');
            break;
          case 'phong_sx':
            cmp = a.phong_sx.localeCompare(b.phong_sx);
            break;
          case 'ma_hang':
            cmp = a.ma_hang.localeCompare(b.ma_hang);
            break;
          case 'ngay_tao': {
            const timeA = a._createdAtMs ?? (a.ngay_tao ? parseFlexibleDate(a.ngay_tao)?.getTime() ?? 0 : 0);
            const timeB = b._createdAtMs ?? (b.ngay_tao ? parseFlexibleDate(b.ngay_tao)?.getTime() ?? 0 : 0);
            cmp = timeA - timeB;
            break;
          }
          case 'nguoi_tao':
            cmp = (a.nguoi_tao ?? 0) - (b.nguoi_tao ?? 0);
            break;
          case 'doi_tuong_hang':
            cmp = (a.doi_tuong_hang ?? '').localeCompare(b.doi_tuong_hang ?? '');
            break;
          case 'id_ma_hang':
            cmp = (a.id_ma_hang ?? '').localeCompare(b.id_ma_hang ?? '');
            break;
          case 'kich_thuoc_sp':
            cmp = (a.kich_thuoc_sp ?? '').localeCompare(b.kich_thuoc_sp ?? '');
            break;
          case 'vat_lieu':
            cmp = a.vat_lieu.localeCompare(b.vat_lieu);
            break;
          case 'do_cung':
            cmp = a.do_cung.localeCompare(b.do_cung);
            break;
          case 'so_luong':
            cmp = a.so_luong - b.so_luong;
            break;
          case 'kg_lot':
          case 'kg_Lot':
            cmp = a.kg_Lot - b.kg_Lot;
            break;
          case 'don_vi_tinh':
            cmp = (a.don_vi_tinh ?? '').localeCompare(b.don_vi_tinh ?? '');
            break;
          case 'so_luong_tinh':
            cmp = (a.so_luong_tinh ?? 0) - (b.so_luong_tinh ?? 0);
            break;
          case 'don_gia':
            cmp = (a.don_gia ?? 0) - (b.don_gia ?? 0);
            break;
          case 'thanh_tien':
            cmp = (a.thanh_tien ?? 0) - (b.thanh_tien ?? 0);
            break;
          case 'cty_qt':
          case 'cty_QT':
            cmp = String(a.cty_QT).localeCompare(String(b.cty_QT));
            break;
          case 'trang_thai':
            cmp = (a.trang_thai ?? '').localeCompare(b.trang_thai ?? '');
            break;
          case 'TrangThai':
            cmp = a.TrangThai.localeCompare(b.TrangThai);
            break;
          case 'ten_file_dat_hang':
            cmp = (a.ten_file_dat_hang ?? '').localeCompare(b.ten_file_dat_hang ?? '');
            break;
          case 'ghi_chu_khi_gui':
            cmp = (a.ghi_chu_khi_gui ?? a.ghi_chu ?? '').localeCompare(b.ghi_chu_khi_gui ?? b.ghi_chu ?? '');
            break;
          case 'qc':
            cmp = qcOf(a).localeCompare(qcOf(b));
            break;
          case 'ncc_ngay_qt': {
            const timeA = a.ncc_ngay_qt ? parseFlexibleDate(a.ncc_ngay_qt)?.getTime() ?? 0 : 0;
            const timeB = b.ncc_ngay_qt ? parseFlexibleDate(b.ncc_ngay_qt)?.getTime() ?? 0 : 0;
            cmp = timeA - timeB;
            break;
          }
          case 'ncc_ngay_tra_qt': {
            const timeA = a.ncc_ngay_tra_qt ? parseFlexibleDate(a.ncc_ngay_tra_qt)?.getTime() ?? 0 : 0;
            const timeB = b.ncc_ngay_tra_qt ? parseFlexibleDate(b.ncc_ngay_tra_qt)?.getTime() ?? 0 : 0;
            cmp = timeA - timeB;
            break;
          }
          case 'ncc_id_lot_qt':
            cmp = (a.ncc_id_lot_qt ?? '').localeCompare(b.ncc_id_lot_qt ?? '');
            break;
          case 'ncc_name_qt':
            cmp = (a.ncc_name_qt ?? '').localeCompare(b.ncc_name_qt ?? '');
            break;
          case 'ncc_giando':
            cmp = (a.ncc_giando ?? '').localeCompare(b.ncc_giando ?? '');
            break;
          case 'ncc_ket_qua_hrc':
            cmp = (a.ncc_ket_qua_hrc ?? '').localeCompare(b.ncc_ket_qua_hrc ?? '');
            break;
          case 'ncc_ket_qua_qc':
            cmp = normalizeVendorQcVerdict(a.ncc_ket_qua_qc).localeCompare(normalizeVendorQcVerdict(b.ncc_ket_qua_qc));
            break;
          case 'ncc_don_gia':
            cmp = (a.ncc_don_gia ?? 0) - (b.ncc_don_gia ?? 0);
            break;
          case 'ncc_tatus':
            cmp = normalizeVendorStatus(a.ncc_tatus).localeCompare(normalizeVendorStatus(b.ncc_tatus));
            break;
          case 'ncc_thongtinkhac1':
            cmp = (a.ncc_thongtinkhac1 ?? '').localeCompare(b.ncc_thongtinkhac1 ?? '');
            break;
          case 'ncc_thongtinkhac2':
            cmp = (a.ncc_thongtinkhac2 ?? '').localeCompare(b.ncc_thongtinkhac2 ?? '');
            break;
          case 'ncc_file1':
            cmp = (a.ncc_file1 ?? '').localeCompare(b.ncc_file1 ?? '');
            break;
          case 'ghi_chu':
            cmp = (a.ghi_chu ?? '').localeCompare(b.ghi_chu ?? '');
            break;
          case 'han_tra': {
            const timeA = a._dueAtMs ?? ((a.ncc_ngay_tra_qt || a.han_tra) ? parseFlexibleDate(a.ncc_ngay_tra_qt || a.han_tra || '')?.getTime() ?? 0 : 0);
            const timeB = b._dueAtMs ?? ((b.ncc_ngay_tra_qt || b.han_tra) ? parseFlexibleDate(b.ncc_ngay_tra_qt || b.han_tra || '')?.getTime() ?? 0 : 0);
            cmp = timeA - timeB;
            break;
          }
          case 'ngay_gui_QT':
          default: {
            const timeA = a._sentAtMs ?? (a.ngay_gui_QT ? parseFlexibleDate(a.ngay_gui_QT)?.getTime() ?? 0 : 0);
            const timeB = b._sentAtMs ?? (b.ngay_gui_QT ? parseFlexibleDate(b.ngay_gui_QT)?.getTime() ?? 0 : 0);
            const timeDueA = a._dueAtMs ?? ((a.ncc_ngay_tra_qt || a.han_tra) ? parseFlexibleDate(a.ncc_ngay_tra_qt || a.han_tra || '')?.getTime() ?? 0 : 0);
            const timeDueB = b._dueAtMs ?? ((b.ncc_ngay_tra_qt || b.han_tra) ? parseFlexibleDate(b.ncc_ngay_tra_qt || b.han_tra || '')?.getTime() ?? 0 : 0);
            cmp = (timeA - timeB) || (timeDueA - timeDueB);
            break;
          }
        }
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [all, filters, sortCol, sortDir, failedIds, deferredGlobalSearch]);

  return {
    allMaterials,
    allVendors,
    workshops,
    countriesList,
    targetItemsList,
    sheetStatusesList,
    vendorStatusesList,
    vendorQcVerdictsList,
    counts,
    rows,
  };
}

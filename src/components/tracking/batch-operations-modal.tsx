import React, { useState, useEffect, useMemo, useRef, useId } from 'react';
import {
  PenLine,
  X,
  Search,
  Check,
  Lock,
  Upload,
  FileText,
  Layers,
  Sparkles,
  ArrowRight,
  ExternalLink,
  Plus,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useTranslation } from '@/i18n';
import { toast } from 'sonner';
import { playAudioCue } from '@/lib/audio-cues';
import { roleBadge, roleLabel, canViewPricing, type Role } from '@/lib/dynamo-auth';
import { HeatTreatmentCycle } from '@/components/technical-charts/heat-treatment-cycle/heat-treatment-cycle';
import {
  HEAT_CYCLE_PRESETS,
  isPresetRecommended,
} from '@/components/technical-charts/heat-treatment-cycle/heat-cycle-modal';
import {
  HeatStepParam,
  parseHeatCycleShorthand,
  formatHeatCycleShorthand,
} from '@/components/technical-charts/heat-treatment-cycle/heat-cycle-types';
import {
  AttachmentItem,
  detectCloudSource,
  inferFileType,
  parseMultiUrls,
  smartMatchFileToLot,
  compressImageFile,
  serializeAttachments,
  parseAttachments,
} from './attachment-field';
import type { QTItem, Status, Vendor } from '@/lib/dynamo-data';
import { uploadAttachmentToDrive } from '@/lib/auth.functions';

export type BatchCategory = 'all' | 'technical' | 'commercial' | 'vendor_qc' | 'documents';

export interface BatchFieldDefinition {
  key: keyof QTItem | string;
  label: string;
  category: 'technical' | 'commercial' | 'vendor_qc' | 'documents';
  type: 'text' | 'number' | 'date' | 'select' | 'attachment' | 'heat_cycle';
  options?: string[];
  isMaster?: boolean;
  requiresAdmin?: boolean;
  requiresPricing?: boolean;
  docField?: 'ncc_file1' | 'ncc_thongtinkhac1' | 'ncc_thongtinkhac2';
}

export const BATCH_FIELDS_CONFIG: BatchFieldDefinition[] = [
  // 1. Kỹ thuật & Nội bộ
  { key: 'phong_sx', label: 'Phân xưởng', category: 'technical', type: 'text', isMaster: true },
  { key: 'doi_tuong_hang', label: 'Đối tượng hàng', category: 'technical', type: 'text', isMaster: true },
  { key: 'id_ma_hang', label: 'Mã phôi / Bản vẽ', category: 'technical', type: 'text', isMaster: true },
  { key: 'so_luong', label: 'Số lượng chi tiết', category: 'technical', type: 'number' },
  { key: 'vat_lieu', label: 'Mác thép / Vật liệu', category: 'technical', type: 'text' },
  { key: 'do_cung', label: 'Độ cứng yêu cầu', category: 'technical', type: 'text' },
  { key: 'kich_thuoc_sp', label: 'Quy cách kích thước', category: 'technical', type: 'text' },
  { key: 'kg_Lot', label: 'Khối lượng lô (kg)', category: 'technical', type: 'number' },
  { key: 'don_vi_tinh', label: 'Đơn vị tính', category: 'technical', type: 'text' },
  { key: 'ncc_giando', label: 'Giản đồ nhiệt', category: 'technical', type: 'heat_cycle' },

  // 2. Thương mại & Logistics
  { key: 'TrangThai', label: 'Trạng thái Logistics', category: 'commercial', type: 'select', options: ['Chờ xuất xưởng', 'Đang tại Vendor', 'Đã nhập kho'] },
  { key: 'cty_QT', label: 'Đối tác gia công', category: 'commercial', type: 'select', options: ['YAMAICHI', 'PROVISION'], requiresAdmin: true },
  { key: 'ngay_gui_QT', label: 'Ngày gửi QT', category: 'commercial', type: 'date' },
  { key: 'han_tra', label: 'Hạn trả hàng', category: 'commercial', type: 'date' },
  { key: 'don_gia', label: 'Đơn giá nội bộ', category: 'commercial', type: 'number', requiresPricing: true },
  { key: 'ty_gia', label: 'Tỷ giá', category: 'commercial', type: 'number', requiresPricing: true },
  { key: 'so_dat_hang', label: 'Mã đơn đặt hàng', category: 'commercial', type: 'text' },
  { key: 'ghi_chu', label: 'Ghi chú điều độ', category: 'commercial', type: 'text' },

  // 3. Phản hồi NCC Ghi
  { key: 'ncc_ngay_qt', label: 'NCC Ngày QT', category: 'vendor_qc', type: 'date' },
  { key: 'ncc_ngay_tra_qt', label: 'NCC Ngày trả QT', category: 'vendor_qc', type: 'date' },
  { key: 'ncc_so_lo', label: 'NCC Số lò / Lô QT', category: 'vendor_qc', type: 'text' },
  { key: 'ncc_ten_qt', label: 'NCC Tên mẻ QT', category: 'vendor_qc', type: 'text' },
  { key: 'ncc_ket_qua_hrc', label: 'NCC Độ cứng đo', category: 'vendor_qc', type: 'text' },
  { key: 'ncc_ket_qua_qc', label: 'NCC Nghiệm thu QC', category: 'vendor_qc', type: 'select', options: ['', 'PASS', 'FAIL'] },
  { key: 'ncc_tatus', label: 'NCC Tiến độ', category: 'vendor_qc', type: 'select', options: ['', 'WAIT', 'HEAT', 'DONE'] },
  { key: 'ncc_don_gia', label: 'NCC Đơn giá báo', category: 'vendor_qc', type: 'number', requiresPricing: true },
  { key: 'ncc_thongtinkhac1', label: 'NCC Ghi chú 1 / PO', category: 'vendor_qc', type: 'text' },
  { key: 'ncc_thongtinkhac2', label: 'NCC Ghi chú 2 / Báo giá', category: 'vendor_qc', type: 'text' },

  // 4. Tài liệu & Chứng chỉ (Upload)
  { key: 'ncc_file1', label: 'Chứng chỉ QT', category: 'documents', type: 'attachment', docField: 'ncc_file1' },
  { key: 'doc_po', label: 'File PO / Đơn hàng', category: 'documents', type: 'attachment', docField: 'ncc_thongtinkhac1' },
  { key: 'doc_quote', label: 'Báo giá NCC', category: 'documents', type: 'attachment', docField: 'ncc_thongtinkhac2' },
];

/** Mapping between batch document chips and actual QTItem columns */
export const DOC_FIELD_MAPPING: Record<string, { col: string; label: string }> = {
  ncc_file1: { col: 'ncc_file1', label: 'Chứng chỉ QT' },
  doc_po: { col: 'ncc_thongtinkhac1', label: 'File PO / Đơn hàng' },
  doc_quote: { col: 'ncc_thongtinkhac2', label: 'Báo giá NCC' },
};

/** 6 Absolute Immutable Master Identifiers (Strictly Locked for All Roles) */
export const MASTER_IMMUTABLE_KEYS = new Set([
  'ma_hang',
  'ngay_tao',
  'quoc_gia',
  'phong_sx',
  'doi_tuong_hang',
  'id_ma_hang',
]);

/** Evaluates whether a field is editable given user role according to MES RBAC */
export function isFieldEditableByRole(fieldKey: string, role: Role | string): boolean {
  if (MASTER_IMMUTABLE_KEYS.has(fieldKey)) {
    return false;
  }
  if (role === 'viewer') {
    return false;
  }
  if (fieldKey === 'cty_QT') {
    return role === 'admin';
  }
  if (fieldKey === 'don_gia' || fieldKey === 'ty_gia' || fieldKey === 'ncc_don_gia') {
    return role === 'admin' || role === 'leader';
  }
  if (typeof role === 'string' && role.startsWith('qt_')) {
    // Partner roles can only edit vendor response columns (ncc_*)
    return fieldKey.startsWith('ncc_');
  }
  return true;
}

/** Summarizes distribution of current values across lots for a specific field */
export function calculateFieldDistribution(items: QTItem[], fieldKey: keyof QTItem): string {
  if (!items || items.length === 0) return 'Không có lô nào';

  const freq = new Map<string, number>();
  let emptyCount = 0;

  for (const item of items) {
    const val = item[fieldKey];
    if (val === undefined || val === null || String(val).trim() === '') {
      emptyCount++;
    } else {
      const strVal = String(val).trim();
      freq.set(strVal, (freq.get(strVal) || 0) + 1);
    }
  }

  const parts: string[] = [];
  const sortedEntries = Array.from(freq.entries()).sort((a, b) => b[1] - a[1]);

  // If attachment or long text, summarize count
  if (fieldKey === 'ncc_file1' || fieldKey === 'ncc_giando') {
    const hasDataCount = items.length - emptyCount;
    if (hasDataCount > 0) parts.push(`${hasDataCount} lô có dữ liệu`);
    if (emptyCount > 0) parts.push(`${emptyCount} lô trống`);
    return parts.join(', ');
  }

  for (const [val, count] of sortedEntries.slice(0, 3)) {
    parts.push(`${val} (${count} lô)`);
  }

  if (sortedEntries.length > 3) {
    const remaining = sortedEntries.slice(3).reduce((acc, [, c]) => acc + c, 0);
    parts.push(`khác (${remaining} lô)`);
  }

  if (emptyCount > 0) {
    parts.push(`trống (${emptyCount} lô)`);
  }

  return parts.join(', ') || 'Chưa có dữ liệu';
}

export interface LotDiffItem {
  field: string;
  label: string;
  from: string;
  to: string;
}

/** Computes live diff between existing lot data and candidate patch */
export function computeLotDiff(lot: QTItem, patch: Partial<QTItem>): LotDiffItem[] {
  const diffs: LotDiffItem[] = [];
  for (const [key, newVal] of Object.entries(patch)) {
    if (newVal === undefined) continue;
    const oldVal = (lot as any)[key];
    const oldStr = oldVal !== undefined && oldVal !== null ? String(oldVal).trim() : '';
    const newStr = newVal !== null ? String(newVal).trim() : '';

    if (oldStr !== newStr) {
      const def = BATCH_FIELDS_CONFIG.find((f) => f.key === key);
      const label = def?.label || key;
      diffs.push({
        field: key,
        label,
        from: oldStr || '—',
        to: newStr || '—',
      });
    }
  }
  return diffs;
}

export interface BatchOperationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: QTItem[];
  role: Role | string;
  onApply: (patchMap: Map<string, Partial<QTItem>>) => void;
}

export const BatchOperationsModal: React.FC<BatchOperationsModalProps> = ({
  isOpen,
  onClose,
  items,
  role,
  onApply,
}) => {
  const { t } = useTranslation();
  // State 1: Active lots selection (right column)
  const [activeLotIds, setActiveLotIds] = useState<Set<string>>(() => new Set(items.map((i) => i.ID_Key)));
  const [lotSearch, setLotSearch] = useState('');

  // State 2: Progressive disclosure field selection (left column)
  const [fieldSearch, setFieldSearch] = useState('');
  const [activeTab, setActiveTab] = useState<BatchCategory>('all');
  const [selectedFieldKeys, setSelectedFieldKeys] = useState<Set<string>>(new Set());

  // State 3: Values for active field editors
  const [fieldValues, setFieldValues] = useState<Record<string, any>>({});

  // State 4: Batch Document Upload Settings (Single Source of Truth: target columns bound to selectedFieldKeys)
  const [assignmentStrategy, setAssignmentStrategy] = useState<'shared' | 'smart'>('shared');
  const [writePolicy, setWritePolicy] = useState<'append' | 'replace'>('append');
  const [stagedFiles, setStagedFiles] = useState<{ file: File; dataUri?: string; name: string }[]>([]);
  const [stagedUrls, setStagedUrls] = useState<AttachmentItem[]>([]);
  const [urlInput, setUrlInput] = useState('');
  const [urlNote, setUrlNote] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [editingUrlIdx, setEditingUrlIdx] = useState<number | null>(null);
  const [editingNameValue, setEditingNameValue] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const urlInputId = useId();

  // Active target document columns derived directly from selectedFieldKeys (Single Source of Truth)
  const activeDocColumns = useMemo(() => {
    const cols = new Set<string>();
    for (const [chipKey, info] of Object.entries(DOC_FIELD_MAPPING)) {
      if (selectedFieldKeys.has(chipKey)) {
        cols.add(info.col);
      }
    }
    return cols;
  }, [selectedFieldKeys]);

  // Tab switch handler
  const handleTabChange = (tab: BatchCategory) => {
    setActiveTab(tab);
  };

  // Summary telemetry for header
  const totalPieces = useMemo(() => items.reduce((acc, i) => acc + (Number(i.so_luong) || 0), 0), [items]);
  const totalWeight = useMemo(() => Math.round(items.reduce((acc, i) => acc + (Number(i.kg_Lot) || 0), 0) * 10) / 10, [items]);

  // Filtered fields list by tab & search query
  const filteredFields = useMemo(() => {
    return BATCH_FIELDS_CONFIG.filter((f) => {
      if (activeTab !== 'all' && f.category !== activeTab) return false;
      if (fieldSearch.trim()) {
        const query = fieldSearch.toLowerCase();
        return f.label.toLowerCase().includes(query) || String(f.key).toLowerCase().includes(query);
      }
      return true;
    });
  }, [activeTab, fieldSearch]);

  // Toggle field selection chip
  const toggleField = (key: string) => {
    const isAllowed = isFieldEditableByRole(key, role);
    if (!isAllowed) {
      playAudioCue('beep');
      toast.warning(t('tracking.batchModal.noPermissionField') || 'Vai trò của bạn không có quyền sửa thông số này');
      return;
    }
    const next = new Set(selectedFieldKeys);
    if (next.has(key)) {
      next.delete(key);
      const nextValues = { ...fieldValues };
      delete nextValues[key];
      setFieldValues(nextValues);
    } else {
      next.add(key);
      playAudioCue('pop');
    }
    setSelectedFieldKeys(next);
  };

  // Handle local files drop / input: prefer Google Drive upload via Code.gs (≤ 3MB), fallback to compact Base64
  const handleProcessFile = async (file: File) => {
    const MAX_DRIVE_BYTES = 3 * 1024 * 1024;
    if (file.size > MAX_DRIVE_BYTES) {
      playAudioCue('beep');
      toast.error(
        `Tệp ${file.name} vượt quá 3MB (${(file.size / (1024 * 1024)).toFixed(1)}MB). Vui lòng tải lên Google Drive/OneDrive và dán liên kết.`,
      );
      return;
    }

    const webhook = typeof window !== 'undefined' ? window.localStorage.getItem('dynamo-webhook') ?? '' : '';

    if (file.type.startsWith('image/')) {
      toast.info(t('tracking.attachments.uploadingToDrive', { name: file.name }) || `Đang tải ${file.name} lên Google Drive...`);
      try {
        const driveDataUri = await compressImageFile(file, 2_000_000, 1600);
        const driveRes = await uploadAttachmentToDrive({
          data: {
            fileName: file.name,
            mimeType: 'image/jpeg',
            base64Data: driveDataUri,
            ...(webhook ? { webhook } : {}),
          },
        }).catch(() => null);

        if (driveRes && driveRes.ok && driveRes.url) {
          setStagedFiles((prev) => [...prev, { file, dataUri: driveRes.url!, name: file.name }]);
          playAudioCue('success');
          toast.success(t('tracking.attachments.driveUploadSuccess', { name: file.name }) || `Đã tải lên Google Drive: ${file.name}`);
          return;
        }

        const compressed = await compressImageFile(file, 46080, 1000);
        setStagedFiles((prev) => [...prev, { file, dataUri: compressed, name: file.name }]);
        playAudioCue('success');
        toast.success(t('tracking.attachments.imageAdded', { name: file.name }) || `Đã thêm ảnh: ${file.name}`);
      } catch {
        toast.error(t('tracking.attachments.imageError') || 'Lỗi khi nén ảnh');
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const rawDataUri = reader.result;
      const driveRes = await uploadAttachmentToDrive({
        data: {
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          base64Data: rawDataUri,
          ...(webhook ? { webhook } : {}),
        },
      }).catch(() => null);

      if (driveRes && driveRes.ok && driveRes.url) {
        setStagedFiles((prev) => [...prev, { file, dataUri: driveRes.url!, name: file.name }]);
        playAudioCue('success');
        toast.success(t('tracking.attachments.driveUploadSuccess', { name: file.name }) || `Đã tải lên Google Drive: ${file.name}`);
        return;
      }

      if (file.size > 51200) {
        playAudioCue('beep');
        toast.error(
          `Tệp ${file.name} vượt quá 50KB. Để bảo vệ dữ liệu Google Sheets, vui lòng tải tệp lên Google Drive/OneDrive và dán liên kết vào ô bên dưới.`,
        );
        return;
      }

      setStagedFiles((prev) => [...prev, { file, dataUri: rawDataUri, name: file.name }]);
      playAudioCue('success');
      toast.success(t('tracking.attachments.fileAdded', { name: file.name }) || `Đã thêm tệp: ${file.name}`);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      Array.from(e.dataTransfer.files).forEach(handleProcessFile);
    }
  };

  const handleAddMultiUrls = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parsed = parseMultiUrls(urlInput, urlNote.trim() || 'Tài liệu');
    if (parsed.length === 0) {
      toast.error(t('tracking.attachments.invalidUrl') || 'Vui lòng nhập đường dẫn URL hợp lệ (bắt đầu bằng http:// hoặc https://)');
      return;
    }
    setStagedUrls((prev) => [...prev, ...parsed]);
    setUrlInput('');
    setUrlNote('');
    playAudioCue('success');
    toast.success(t('tracking.attachments.linksAdded', { count: parsed.length }) || `Đã thêm ${parsed.length} liên kết tài liệu`);
  };

  // Run Smart Match and auto-uncheck non-matching lots
  const handleSmartMatch = (overrideFiles?: { name: string }[], overrideUrls?: AttachmentItem[]) => {
    const filesToMatch = overrideFiles || stagedFiles;
    const urlsToMatch = overrideUrls || stagedUrls;

    if (filesToMatch.length === 0 && urlsToMatch.length === 0) {
      toast.warning(t('tracking.batchModal.uploadBeforeSmartMatch') || 'Vui lòng tải lên tệp hoặc dán liên kết trước khi kích hoạt Smart Match');
      return;
    }

    const matchedIds = new Set<string>();
    const allFileNames = [
      ...filesToMatch.map((f) => f.name),
      ...urlsToMatch.map((u) => u.name),
    ];

    for (const lot of items) {
      const isMatched = allFileNames.some((fileName) =>
        smartMatchFileToLot(fileName, lot.ma_hang, lot.id_ma_hang, lot.So_DatHang, lot.ID_Key)
      );
      if (isMatched) {
        matchedIds.add(lot.ID_Key);
      }
    }

    setActiveLotIds(matchedIds);
    setAssignmentStrategy('smart');
    playAudioCue('success');
    toast.info(t('tracking.batchModal.smartMatchComplete', { matched: matchedIds.size, total: items.length }) || `Smart Match hoàn tất: Khớp ${matchedIds.size}/${items.length} lô. Các lô không khớp đã được tự động bỏ tích.`);
  };

  // Sửa nhanh tên tệp/link và tự động chạy Smart Match
  const handleRenameStagedUrl = (idx: number, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) {
      setEditingUrlIdx(null);
      return;
    }
    const finalName = trimmed.toLowerCase().endsWith('.pdf') ? trimmed : `${trimmed}.pdf`;
    const nextUrls = stagedUrls.map((u, i) => (i === idx ? { ...u, name: finalName } : u));
    setStagedUrls(nextUrls);
    setEditingUrlIdx(null);
    toast.success(t('tracking.attachments.renamedFile', { name: finalName }) || `Đã đổi tên thành: ${finalName}`);
    // Tự động kích hoạt Smart Match theo tên mới ngay lập tức
    handleSmartMatch(stagedFiles, nextUrls);
  };

  // Compute final patch per lot
  const candidatePatchMap = useMemo(() => {
    const map = new Map<string, Partial<QTItem>>();
    const activeLots = items.filter((i) => activeLotIds.has(i.ID_Key));

    for (const lot of activeLots) {
      const patch: Partial<QTItem> = {};

      // 1. Regular fields
      for (const [key, val] of Object.entries(fieldValues)) {
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          (patch as any)[key] = val;
        }
      }

      // 2. Document upload fields
      const isDocTabActive = selectedFieldKeys.has('ncc_file1') ||
        selectedFieldKeys.has('doc_po') ||
        selectedFieldKeys.has('doc_quote') ||
        activeTab === 'documents';

      if (isDocTabActive && (stagedFiles.length > 0 || stagedUrls.length > 0)) {
        // Collect files applicable to this lot
        const lotAttachments: AttachmentItem[] = [];

        if (assignmentStrategy === 'shared') {
          // Attach all staged files/URLs
          for (let idx = 0; idx < stagedFiles.length; idx++) {
            const f = stagedFiles[idx];
            if (f && f.dataUri) {
              lotAttachments.push({
                id: `staged-${lot.ID_Key}-${idx}`,
                name: f.name,
                url: f.dataUri,
                type: inferFileType(f.dataUri, f.name),
                source: 'generic',
                size: `${Math.ceil(f.dataUri.length / 1370)} KB`,
                uploadedAt: new Date().toISOString(),
              });
            }
          }
          lotAttachments.push(...stagedUrls);
        } else {
          // Smart Match: attach only files matching this lot's ma_hang / id_ma_hang / So_DatHang / ID_Key
          for (let idx = 0; idx < stagedFiles.length; idx++) {
            const f = stagedFiles[idx];
            if (f && f.dataUri && smartMatchFileToLot(f.name, lot.ma_hang, lot.id_ma_hang, lot.So_DatHang, lot.ID_Key)) {
              lotAttachments.push({
                id: `staged-match-${lot.ID_Key}-${idx}`,
                name: f.name,
                url: f.dataUri,
                type: inferFileType(f.dataUri, f.name),
                source: 'generic',
                size: `${Math.ceil(f.dataUri.length / 1370)} KB`,
                uploadedAt: new Date().toISOString(),
              });
            }
          }
          for (const u of stagedUrls) {
            if (smartMatchFileToLot(u.name, lot.ma_hang, lot.id_ma_hang, lot.So_DatHang, lot.ID_Key)) {
              lotAttachments.push(u);
            }
          }
        }

        if (lotAttachments.length > 0) {
          for (const col of activeDocColumns) {
            const existingRaw = (lot as any)[col] as string | undefined;
            const existingItems = parseAttachments(existingRaw);
            const finalItems = writePolicy === 'append' ? [...existingItems, ...lotAttachments] : lotAttachments;
            (patch as any)[col] = serializeAttachments(finalItems);
          }
        }
      }

      if (Object.keys(patch).length > 0) {
        map.set(lot.ID_Key, patch);
      }
    }

    return map;
  }, [
    items,
    activeLotIds,
    fieldValues,
    selectedFieldKeys,
    activeTab,
    stagedFiles,
    stagedUrls,
    assignmentStrategy,
    writePolicy,
    activeDocColumns,
  ]);

  // Total affected lots and total fields modified
  const totalModificationsCount = useMemo(() => {
    let count = 0;
    candidatePatchMap.forEach((patch) => {
      count += Object.keys(patch).length;
    });
    return count;
  }, [candidatePatchMap]);

  const handleConfirmSubmit = () => {
    if (activeLotIds.size === 0) {
      toast.warning(t('tracking.batchModal.selectAtLeastOneLot') || 'Vui lòng chọn ít nhất 1 lô để áp dụng');
      return;
    }
    if ((stagedFiles.length > 0 || stagedUrls.length > 0) && activeDocColumns.size === 0) {
      toast.warning(t('tracking.batchModal.docColRequired') || 'Bạn đã thêm tệp đính kèm nhưng chưa chọn cột nhận tệp. Vui lòng bấm chọn ít nhất 1 thẻ phía trên (VD: + Chứng chỉ QT, + Giản đồ nhiệt...).');
      return;
    }
    if (totalModificationsCount === 0) {
      toast.warning(t('tracking.batchModal.noParamsModified') || 'Chưa có thông số nào được chỉnh sửa hoặc tệp nào được gán');
      return;
    }
    onApply(candidatePatchMap);
    playAudioCue('success');
    toast.success(t('tracking.batchModal.appliedSuccess', { count: candidatePatchMap.size }) || `Đã áp dụng cập nhật cho ${candidatePatchMap.size} lô thành công!`);
    onClose();
  };

  // Handle Escape key to close modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-[1px] animate-in fade-in-0 duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="max-w-[1260px] 2xl:max-w-[1360px] w-[96vw] max-h-[92vh] rounded-xl border border-slate-200 bg-white p-0 shadow-2xl flex flex-col overflow-hidden text-slate-900 animate-slide-up"
        style={{ borderRadius: '12px' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. Modal Header (Phong cách Slate tương phản cao, icon bo tròn hộp nổi bật) */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-800 font-bold text-base shadow-inner">
              <PenLine size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight uppercase whitespace-nowrap">
                  {t('tracking.batchModal.title', { count: items.length }) || `THAO TÁC HÀNG LOẠT (${items.length} LÔ)`}
                </h2>
                <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-slate-100 text-slate-700 border border-slate-300 whitespace-nowrap">
                  {t('tracking.batchModal.role', { role: roleLabel(role as Role) }) || `Quyền: ${roleLabel(role as Role)}`}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('tracking.batchModal.description', { pieces: totalPieces, weight: totalWeight }) || (
                  <>Cập nhật đồng bộ các thông số và tài liệu cho toàn bộ lô được chọn • <span className="font-medium text-slate-700">{totalPieces} chi tiết • {totalWeight} kg</span></>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center text-base transition cursor-pointer"
            title={t('tracking.lotDetail.closeEsc') || 'Đóng (Esc)'}
          >
            <X size={18} />
          </button>
        </div>

        {/* 2. Modal Body: Split 2 Columns 7/5 (58% Trái - 42% Phải) */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 min-h-0">
          {/* CỘT TRÁI (7/12 ~ 58%): BỘ CHỌN TRƯỜNG THEO RBAC & KHUNG NHẬP LIỆU ĐỘNG */}
          <div className="lg:col-span-7 flex flex-col min-h-0 bg-white">
            {/* Sticky Field Picker Header */}
            <div className="p-4 border-b border-slate-200 bg-slate-50/70 space-y-2.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 whitespace-nowrap">
                  {t('tracking.batchModal.step1') || '1. Chọn thông số cần cập nhật đồng bộ'}
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFieldKeys(new Set());
                      setFieldValues({});
                    }}
                    className="text-[11px] text-rose-600 hover:text-rose-700 font-medium cursor-pointer whitespace-nowrap"
                  >{t('tracking.batchModal.deselectAllFields') || 'Bỏ chọn hết trường'}</button>
                </div>
              </div>

              {/* Search + Category Filter Tabs (Single clean row, no line wrap) */}
              <div className="flex flex-nowrap items-center gap-2">
                <div className="relative w-56 sm:w-64 shrink-0">
                  <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder={t('tracking.batchModal.searchFieldPlaceholder') || 'Tìm nhanh thông số...'}
                    value={fieldSearch}
                    onChange={(e) => setFieldSearch(e.target.value)}
                    className="w-full pl-7 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900 font-sans"
                  />
                </div>

                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] shrink-0">
                  {(
                    [
                      { id: 'all', label: 'Tất cả' },
                      { id: 'documents', label: '📎 Tài liệu' },
                      { id: 'technical', label: 'Kỹ thuật' },
                      { id: 'commercial', label: 'PO & Giá' },
                      { id: 'vendor_qc', label: 'NCC Ghi' },
                    ] as { id: BatchCategory; label: string }[]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleTabChange(tab.id)}
                      className={`px-2.5 py-1 rounded-md transition cursor-pointer font-medium whitespace-nowrap ${activeTab === tab.id
                          ? 'bg-slate-900 text-white font-semibold shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* RBAC Interactive Field Chips Container */}
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pt-0.5 pr-1">
                {filteredFields.map((field) => {
                  const isSelected = selectedFieldKeys.has(field.key as string);
                  const isAllowed = isFieldEditableByRole(field.key as string, role);

                  if (!isAllowed) {
                    return (
                      <button
                        key={field.key as string}
                        type="button"
                        disabled
                        title={t('tracking.batchModal.noPermissionField') || 'Vai trò của bạn không có quyền sửa thông số này'}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-medium border border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed flex items-center gap-1 opacity-75"
                      >
                        <Lock size={11} className="shrink-0" />
                        <span>{field.label}</span>
                      </button>
                    );
                  }

                  if (isSelected) {
                    return (
                      <button
                        key={field.key as string}
                        type="button"
                        onClick={() => toggleField(field.key as string)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-900 bg-[#111827] text-white shadow-sm flex items-center gap-1 transition cursor-pointer"
                      >
                        <Check size={12} className="shrink-0" />
                        <span>{field.label}</span>
                      </button>
                    );
                  }

                  return (
                    <button
                      key={field.key as string}
                      type="button"
                      onClick={() => toggleField(field.key as string)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium border border-slate-300 bg-white text-slate-700 hover:border-slate-900 hover:text-slate-900 flex items-center gap-1 transition cursor-pointer"
                    >
                      <Plus size={11} className="shrink-0 text-slate-400" />
                      <span>{field.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Active Field Editors + Batch Document Uploader */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-white">
              {selectedFieldKeys.size === 0 && activeTab !== 'documents' ? (
                <div className="border border-dashed border-slate-300 rounded-xl p-8 text-center bg-slate-50/50">
                  <div className="text-base font-semibold text-slate-700">{t('tracking.batchModal.noFieldSelectedTitle') || 'Chưa chọn thông số nào để cập nhật'}</div>
                  <p className="text-xs text-slate-500 mt-1">{t('tracking.batchModal.noFieldSelectedDesc') || 'Hãy bấm vào các thẻ thông số phía trên (VD: + CHỨNG CHỈ QT, + ĐỘ CỨNG, + HẠN TRẢ) để mở khung nhập liệu đồng bộ.'}</p>
                </div>
              ) : null}

              {/* Special: Batch Document Upload Card */}
              {(activeTab === 'documents' ||
                selectedFieldKeys.has('ncc_file1') ||
                selectedFieldKeys.has('doc_po') ||
                selectedFieldKeys.has('doc_quote')) && (
                  <div className="border border-slate-900 dark:border-slate-700 rounded-xl p-3.5 bg-white dark:bg-card shadow-sm space-y-3">
                    {/* Hàng 1: Tiêu đề Card và Nút đóng */}
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold uppercase shrink-0">{t('tracking.batchModal.uploadCardTitle') || 'UPLOAD HÀNG LOẠT'}</span>
                        <span className="text-xs font-bold uppercase tracking-wide text-slate-900 dark:text-slate-100 whitespace-nowrap">{t('tracking.batchModal.uploadCardSubtitle') || 'ĐÍNH KÈM TÀI LIỆU & CHỨNG CHỈ GIA CÔNG'}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = new Set(selectedFieldKeys);
                          next.delete('ncc_file1');
                          next.delete('doc_po');
                          next.delete('doc_quote');
                          setSelectedFieldKeys(next);
                          if (activeTab === 'documents') {
                            setActiveTab('all');
                          }
                        }}
                        className="text-slate-400 hover:text-rose-600 text-xs px-1 cursor-pointer shrink-0"
                        title={t('tracking.batchModal.closeUpload') || 'Đóng khung Upload'}
                      >
                        <X size={14} />
                      </button>
                    </div>

                    {/* Hàng 2: Hàng độc lập hiển thị Cột nhận tệp */}
                    <div className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap min-h-[34px]">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold uppercase text-slate-600 dark:text-slate-400 shrink-0">
                          {t('tracking.batchModal.targetDocColumns', { count: activeDocColumns.size }) || `Cột nhận tệp (${activeDocColumns.size}):`}
                        </span>
                        {activeDocColumns.size > 0 ? (
                          Array.from(activeDocColumns).map((col) => {
                            const info = Object.values(DOC_FIELD_MAPPING).find((m) => m.col === col);
                            return (
                              <span
                                key={col}
                                className="px-2 py-0.5 rounded bg-slate-900 text-white font-mono font-bold text-[11px] flex items-center gap-1 shadow-xs"
                              >
                                <Check size={11} className="text-emerald-400 shrink-0" />
                                <span>{info?.label || col}</span>
                              </span>
                            );
                          })
                        ) : (
                          <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium italic">
                            {t('tracking.batchModal.noTargetDocColumns') || 'Chưa chọn cột nhận tệp — Vui lòng bấm chọn thẻ phía trên (+ Chứng chỉ QT, + Giản đồ nhiệt...)'}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Step A: Phương thức phân bổ & Step B: Chế độ ghi dữ liệu */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                        <div className="text-[10.5px] font-bold uppercase text-slate-700">
                          {t('tracking.batchModal.allocationMethod') || 'A. Phương thức phân bổ tệp'}
                        </div>
                        <div className="grid grid-cols-2 gap-1 bg-slate-200/70 p-0.5 rounded-md text-[11px]">
                          <button
                            type="button"
                            onClick={() => setAssignmentStrategy('shared')}
                            className={`py-1 px-2 rounded font-semibold transition cursor-pointer ${assignmentStrategy === 'shared' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                              }`}
                          >
                            {t('tracking.batchModal.allocSync', { count: activeLotIds.size }) || `Đồng bộ (${activeLotIds.size} lô)`}
                          </button>
                          <button
                            type="button"
                            onClick={() => setAssignmentStrategy('smart')}
                            className={`py-1 px-2 rounded font-semibold transition cursor-pointer ${assignmentStrategy === 'smart' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                              }`}
                          >{t('tracking.batchModal.allocSmartMatch') || 'Tự khớp Mã hàng'}</button>
                        </div>
                        <p className="text-[10px] text-slate-500 leading-tight">
                          {assignmentStrategy === 'shared'
                            ? (t('tracking.batchModal.allocSyncDesc') || 'Gắn cùng 1 bộ tệp/link cho toàn bộ các lô được chọn.')
                            : (t('tracking.batchModal.allocSmartMatchDesc') || 'Sửa tên file (VD: 9690-C17.pdf) để gắn tự động vào đúng mã hàng.')}
                        </p>
                      </div>

                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                        <div className="text-[10.5px] font-bold uppercase text-slate-700">
                          {t('tracking.batchModal.writeMode') || 'B. Chế độ ghi dữ liệu'}
                        </div>
                        <div className="grid grid-cols-2 gap-1 bg-slate-200/70 p-0.5 rounded-md text-[11px]">
                          <button
                            type="button"
                            onClick={() => setWritePolicy('append')}
                            className={`py-1 px-2 rounded font-semibold transition cursor-pointer ${writePolicy === 'append' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                              }`}
                          >{t('tracking.batchModal.modeAppend') || 'Cộng nối (Append)'}</button>
                          <button
                            type="button"
                            onClick={() => setWritePolicy('replace')}
                            className={`py-1 px-2 rounded font-semibold transition cursor-pointer ${writePolicy === 'replace' ? 'bg-amber-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                              }`}
                          >{t('tracking.batchModal.modeReplace') || 'Ghi đè (Replace)'}</button>
                        </div>
                        <p className="text-[10px] text-slate-500 leading-tight">
                          {writePolicy === 'append'
                            ? (t('tracking.batchModal.modeAppendDesc') || 'An toàn: Giữ nguyên tệp cũ và cộng nối thêm tệp mới vào danh sách.')
                            : (t('tracking.batchModal.modeReplaceDesc') || 'Chú ý: Xóa nội dung cột đã chọn và thay mới hoàn toàn.')}
                        </p>
                      </div>
                    </div>

                    {/* Step D: Unified Dropzone To Rộng Thoáng */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragOver(true);
                      }}
                      onDragLeave={() => setIsDragOver(false)}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-xl p-4 text-center transition cursor-pointer ${isDragOver
                          ? 'border-slate-900 bg-slate-100'
                          : 'border-slate-300 bg-slate-50/70 hover:bg-slate-100/80 hover:border-slate-800'
                        }`}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files) Array.from(e.target.files).forEach(handleProcessFile);
                        }}
                      />
                      <div className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-800">
                        <span className="w-6 h-6 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-sm">
                          ↑
                        </span>
                        <span>{t('tracking.batchModal.dropzoneText') || 'Kéo thả nhiều tệp vào đây, hoặc chọn tệp từ máy tính'}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {t('tracking.batchModal.dropzoneHint') || 'Hỗ trợ PDF, Ảnh, Excel (Khuyến nghị <50KB hoặc dán nhiều Link Google Drive / OneDrive bên dưới)'}
                      </p>
                    </div>

                    {/* Multi-URL Cloud Paste Bar */}
                    <form onSubmit={handleAddMultiUrls} className="flex flex-col sm:flex-row gap-2">
                      <label htmlFor={urlInputId} className="sr-only">{t('tracking.attachments.urlPlaceholder') || 'URL tài liệu'}</label>
                      <input
                        id={urlInputId}
                        type="text"
                        placeholder={t('tracking.batchModal.urlInputPlaceholder') || 'Dán Link URL Google Drive / OneDrive (hỗ trợ nhiều link cách nhau bởi dấu phẩy hoặc dòng mới)...'}
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900 font-sans"
                      />
                      <button
                        type="submit"
                        disabled={!urlInput.trim()}
                        className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap transition cursor-pointer disabled:opacity-40"
                      >{t('tracking.batchModal.addLink') || '+ Thêm Link'}</button>
                    </form>

                    {/* Staged file list header without simulation buttons */}
                    <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {t('tracking.batchModal.stagedFilesTitle', { count: stagedFiles.length + stagedUrls.length }) || `DANH SÁCH TỆP CHỜ GẮN (${stagedFiles.length + stagedUrls.length})`}
                      </div>
                      {(stagedFiles.length > 0 || stagedUrls.length > 0) && (
                        <button
                          type="button"
                          onClick={() => {
                            setStagedFiles([]);
                            setStagedUrls([]);
                          }}
                          className="text-[10.5px] text-rose-600 hover:text-rose-700 hover:underline font-medium cursor-pointer"
                        >
                          {t('tracking.batchModal.clearAllFiles', { count: stagedFiles.length + stagedUrls.length }) || `Xóa tất cả tệp (${stagedFiles.length + stagedUrls.length})`}
                        </button>
                      )}
                    </div>

                    {/* Staged file list with Smart Match Status Indicator */}
                    {(stagedFiles.length > 0 || stagedUrls.length > 0) && (
                      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                        {stagedFiles.map((f, i) => {
                          const matchedLots = items.filter((lot) =>
                            smartMatchFileToLot(f.name, lot.ma_hang, lot.id_ma_hang, lot.So_DatHang, lot.ID_Key)
                          );
                          const isMatched = matchedLots.length > 0;

                          return (
                            <div key={i} className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white transition">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-sm">📄</span>
                                <div className="min-w-0">
                                  <span className="text-xs font-semibold text-slate-900 truncate block">{f.name}</span>
                                  {assignmentStrategy === 'smart' && (
                                    <span className={`text-[10px] font-mono px-1 py-0.2 rounded-xs inline-block ${
                                      isMatched ? 'text-emerald-700 bg-emerald-50 border border-emerald-200 font-bold' : 'text-amber-700 bg-amber-50 border border-amber-200'
                                    }`}>
                                      {isMatched ? `✓ Khớp ${matchedLots.length} lô (${matchedLots.map(l => l.ma_hang).slice(0, 2).join(', ')})` : (t('tracking.batchModal.unmatchedLots') || '⚠ Chưa khớp mã lô nào')}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setStagedFiles(stagedFiles.filter((_, idx) => idx !== i))}
                                className="text-slate-400 hover:text-rose-600 text-xs px-1 cursor-pointer"
                              >
                                🗑
                              </button>
                            </div>
                          );
                        })}
                        {stagedUrls.map((u, i) => {
                          const matchedLots = items.filter((lot) =>
                            smartMatchFileToLot(u.name, lot.ma_hang, lot.id_ma_hang, lot.So_DatHang, lot.ID_Key)
                          );
                          const isMatched = matchedLots.length > 0;
                          const isEditingThis = editingUrlIdx === i;

                          return (
                            <div key={i} className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white transition">
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <span className="text-sm">🔗</span>
                                <div className="min-w-0 flex-1">
                                  {isEditingThis ? (
                                    <form
                                      onSubmit={(e) => {
                                        e.preventDefault();
                                        handleRenameStagedUrl(i, editingNameValue);
                                      }}
                                      className="flex items-center gap-1.5 py-0.5"
                                    >
                                      <input
                                        type="text"
                                        autoFocus
                                        value={editingNameValue}
                                        onChange={(e) => setEditingNameValue(e.target.value)}
                                        onBlur={() => handleRenameStagedUrl(i, editingNameValue)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Escape') setEditingUrlIdx(null);
                                        }}
                                        placeholder={t('tracking.batchModal.enterPartNoPlaceholder') || 'Nhập mã hàng (VD: 9662-R1)...'}
                                        className="h-6 px-2 text-xs font-mono font-bold border border-slate-900 rounded bg-white text-slate-900 focus:outline-none flex-1 max-w-[220px]"
                                      />
                                      <button
                                        type="submit"
                                        className="h-6 px-2 rounded bg-slate-900 text-white text-[10px] font-bold cursor-pointer"
                                      >{t('tracking.batchModal.saveAndMatch') || 'Lưu & Khớp'}</button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingUrlIdx(null)}
                                        className="h-6 px-1.5 text-slate-400 hover:text-slate-600 text-xs"
                                      >
                                        ✕
                                      </button>
                                    </form>
                                  ) : (
                                    <div className="flex items-center gap-1.5 group/name">
                                      <span
                                        onClick={() => {
                                          setEditingUrlIdx(i);
                                          setEditingNameValue(u.name.replace(/\.pdf$/i, ''));
                                        }}
                                        title={t('tracking.batchModal.renameHint') || 'Click để đổi tên hoặc gán mã hàng (VD: 9662-R1)'}
                                        className="text-xs font-semibold text-slate-900 truncate block hover:text-blue-700 hover:underline cursor-pointer"
                                      >
                                        {u.name}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingUrlIdx(i);
                                          setEditingNameValue(u.name.replace(/\.pdf$/i, ''));
                                        }}
                                        title={t('tracking.batchModal.renameHint') || 'Click để đổi tên hoặc gán mã hàng (VD: 9662-R1)'}
                                        className="p-0.5 text-slate-400 hover:text-slate-900 opacity-60 group-hover/name:opacity-100 transition cursor-pointer"
                                      >
                                        <PenLine size={12} />
                                      </button>
                                    </div>
                                  )}
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[10px] text-slate-500 font-mono">[{u.source}] {u.size || 'Link Cloud'}</span>
                                    {assignmentStrategy === 'smart' && (
                                      <span className={`text-[10px] font-mono px-1 py-0.2 rounded-xs inline-block ${
                                        isMatched ? 'text-emerald-700 bg-emerald-50 border border-emerald-200 font-bold' : 'text-amber-700 bg-amber-50 border border-amber-200'
                                      }`}>
                                        {isMatched ? `✓ Khớp ${matchedLots.length} lô (${matchedLots.map(l => l.ma_hang).slice(0, 2).join(', ')})` : (t('tracking.batchModal.unmatchedLotsRename') || '⚠ Chưa khớp mã lô nào (Click tên để sửa mã)')}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <a href={u.url} target="_blank" rel="noreferrer" className="p-1 text-slate-400 hover:text-slate-900 text-xs">↗</a>
                                <button
                                  type="button"
                                  onClick={() => setStagedUrls(stagedUrls.filter((_, idx) => idx !== i))}
                                  className="text-slate-400 hover:text-rose-600 text-xs px-1 cursor-pointer"
                                >
                                  🗑
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

              {/* Standard Dynamic Editors */}
              {Array.from(selectedFieldKeys)
                .filter(k => k !== 'ncc_file1' && k !== 'doc_po' && k !== 'doc_quote')
                .map((key) => {
                  const def = BATCH_FIELDS_CONFIG.find((f) => f.key === key);
                  if (!def) return null;
                  const currentDistribution = calculateFieldDistribution(items, key as keyof QTItem);

                  return (
                    <div
                      key={key}
                      className="border border-slate-200 rounded-xl p-3.5 bg-white shadow-sm space-y-2"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2 h-2 rounded-full bg-slate-900 shrink-0"></span>
                          <span className="text-xs font-bold uppercase tracking-wide text-slate-900 whitespace-nowrap">{def.label}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[11px] text-slate-500 truncate max-w-[360px]" title={t('tracking.batchModal.currentDistribution', { dist: currentDistribution }) || `Hiện tại: ${currentDistribution}`}>
                            {t('tracking.batchModal.currentDistribution', { dist: currentDistribution }) || `Hiện tại: ${currentDistribution}`}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleField(key)}
                            className="text-slate-400 hover:text-rose-600 text-xs px-1 cursor-pointer shrink-0"
                          >
                            ✕
                          </button>
                        </div>
                      </div>

                      {def.type === 'heat_cycle' ? (() => {
                        const heatSteps: HeatStepParam[] = fieldValues[key]
                          ? parseHeatCycleShorthand(fieldValues[key])
                          : [
                              { stage: 'Q', temp: undefined, time: undefined },
                              { stage: 'T1', temp: undefined, time: undefined },
                              { stage: 'T2', temp: undefined, time: undefined },
                              { stage: 'T3', temp: undefined, time: undefined },
                            ];
                        const updateHeatStep = (stage: 'Q' | 'T1' | 'T2' | 'T3', field: 'temp' | 'time', valStr: string) => {
                          const numeric = valStr.trim() === '' ? undefined : parseFloat(valStr);
                          const nextSteps = heatSteps.map((s) => (s.stage === stage ? { ...s, [field]: numeric } : s));
                          setFieldValues((prev) => ({ ...prev, [key]: formatHeatCycleShorthand(nextSteps) }));
                        };
                        const refMaterial = items[0]?.vat_lieu;
                        const refHardness = items[0]?.do_cung;
                        return (
                          <div className="space-y-2.5 pt-1">
                            {/* Live Preview SVG */}
                            <div className="rounded-xl border border-slate-900 bg-slate-50/70 p-2.5">
                              <div className="flex items-center justify-between mb-1.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="w-2 h-2 rounded-full bg-slate-900 animate-pulse" />
                                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-900 font-mono">
                                    {t('tracking.heatCycleModal.livePreviewTitle') || 'BIỂU ĐỒ LIVE PREVIEW (ĐỘ CAO CO GIÃN ĐỘNG)'}
                                  </span>
                                </div>
                                <span className="text-[10px] text-slate-500">
                                  {t('tracking.heatCycleModal.livePreviewSubtitle') || 'Tự động co giãn theo nhiệt độ (°C) và thời gian (H)'}
                                </span>
                              </div>
                              <div className="flex justify-center bg-white p-2 rounded-lg border border-slate-200 overflow-x-auto">
                                <HeatTreatmentCycle steps={heatSteps} width="100%" height={125} showFrame={true} />
                              </div>
                            </div>

                            {/* 4 Stage Inputs */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              {heatSteps.map((stg) => {
                                const isFilled = stg.temp !== undefined || stg.time !== undefined;
                                return (
                                  <div
                                    key={stg.stage}
                                    className={`p-2 rounded-lg border bg-white space-y-1.5 transition ${isFilled ? 'border-slate-800 shadow-2xs' : 'border-slate-200'}`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="text-[11px] font-bold font-mono text-slate-900">
                                        [{stg.stage}] {stg.stage === 'Q' ? (t('tracking.heatCycleModal.stageQuench') || 'Tôi') : (t('tracking.heatCycleModal.stageTemper') || 'Ram')}
                                      </span>
                                      {stg.stage === 'T3' && (
                                        <span className="text-[9px] text-slate-400 italic">{t('tracking.heatCycleModal.stageOptional') || 'Tùy chọn'}</span>
                                      )}
                                    </div>
                                    <div className="grid grid-cols-2 gap-1.5">
                                      <div>
                                        <label className="text-[9.5px] font-medium text-slate-500 block truncate">
                                          {t('tracking.heatCycleModal.tempLabel') || 'Nhiệt độ (°C)'}
                                        </label>
                                        <input
                                          type="number"
                                          placeholder={stg.stage === 'Q' ? 'VD: 1020' : 'VD: 540'}
                                          value={stg.temp ?? ''}
                                          onChange={(e) => updateHeatStep(stg.stage, 'temp', e.target.value)}
                                          className="w-full h-7 px-2 text-xs font-mono font-bold border border-slate-300 focus:border-slate-900 bg-white rounded focus:outline-none placeholder:text-slate-300 placeholder:font-normal"
                                        />
                                      </div>
                                      <div>
                                        <label className="text-[9.5px] font-medium text-slate-500 block truncate">
                                          {t('tracking.heatCycleModal.timeLabel') || 'Thời gian (H)'}
                                        </label>
                                        <input
                                          type="number"
                                          step="0.1"
                                          placeholder={stg.stage === 'Q' ? 'VD: 2' : 'VD: 5'}
                                          value={stg.time ?? ''}
                                          onChange={(e) => updateHeatStep(stg.stage, 'time', e.target.value)}
                                          className="w-full h-7 px-2 text-xs font-mono font-bold border border-slate-300 focus:border-slate-900 bg-white rounded focus:outline-none placeholder:text-slate-300 placeholder:font-normal"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Quick Presets */}
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                                <Sparkles size={12} className="text-amber-500" />
                                <span>{t('tracking.heatCycleModal.quickPresetsTitle') || 'NẠP NHANH CÔNG THỨC MẪU (QUICK PRESETS)'}</span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5">
                                {HEAT_CYCLE_PRESETS.map((preset) => {
                                  const recommended = isPresetRecommended(preset, refMaterial, refHardness);
                                  return (
                                    <button
                                      key={preset.id}
                                      type="button"
                                      onClick={() => {
                                        setFieldValues((prev) => ({ ...prev, [key]: preset.shorthand }));
                                        playAudioCue('success');
                                      }}
                                      className={`px-2 py-1.5 rounded border text-left transition flex flex-col justify-between cursor-pointer ${
                                        recommended
                                          ? 'border-amber-400 bg-amber-50/70 ring-1 ring-amber-300 hover:border-amber-500'
                                          : 'border-slate-200 hover:border-slate-800 bg-white hover:bg-slate-50'
                                      }`}
                                      title={`${preset.name}: ${preset.shorthand}`}
                                    >
                                      <div className="flex items-center justify-between gap-1">
                                        <p className="text-[10.5px] font-bold text-slate-900 truncate">{preset.name}</p>
                                        {recommended && (
                                          <span className="shrink-0 px-1 py-0.2 rounded bg-amber-500 text-white text-[8.5px] font-bold uppercase">
                                            {t('tracking.heatCycleModal.recommended') || 'Đề xuất'}
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-[9.5px] text-slate-500 font-mono truncate mt-0.5">{preset.hardness}</p>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Technical Shorthand */}
                            <p className="text-[11px] text-slate-500 font-mono truncate">
                              {t('tracking.heatCycleModal.technicalShorthand') || 'Chuỗi kỹ thuật:'}{' '}
                              <strong className="text-slate-800">
                                {formatHeatCycleShorthand(heatSteps) || (t('tracking.heatCycleModal.uninitialized') || 'Chưa khởi tạo')}
                              </strong>
                            </p>
                          </div>
                        );
                      })() : def.type === 'select' ? (
                        <select
                          value={fieldValues[key] || ''}
                          onChange={(e) =>
                            setFieldValues((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-slate-900 font-medium text-slate-900"
                        >
                          <option value="">{t('tracking.batchModal.selectBatchValue') || '-- Chọn giá trị cập nhật đồng bộ --'}</option>
                          {def.options?.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt || (t('tracking.batchModal.emptyOption') || '(Trống)')}
                            </option>
                          ))}
                        </select>
                      ) : def.type === 'date' ? (
                        <input
                          type="date"
                          value={fieldValues[key] || ''}
                          onChange={(e) =>
                            setFieldValues((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-slate-900 font-medium text-slate-900"
                        />
                      ) : (
                        <input
                          type={def.type === 'number' ? 'number' : 'text'}
                          placeholder={t('tracking.batchModal.inputFieldPlaceholder', { label: def.label }) || `Nhập ${def.label}...`}
                          value={fieldValues[key] ?? ''}
                          onChange={(e) =>
                            setFieldValues((prev) => ({
                              ...prev,
                              [key]: def.type === 'number' ? Number(e.target.value) : e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-slate-900 font-medium text-slate-900"
                        />
                      )}
                    </div>
                  );
                })}
            </div>
          </div>

          {/* CỘT PHẢI (5/12 ~ 42%): DANH SÁCH LÔ ÁP DỤNG & LIVE DIFF PREVIEW (KHÔNG AUDIT TRAIL) */}
          <div className="lg:col-span-5 flex flex-col min-h-0 bg-slate-50/50">
            <div className="p-4 border-b border-slate-200 bg-white space-y-2.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 whitespace-nowrap">
                    {t('tracking.batchModal.step2') || '2. Danh sách lô áp dụng & Xem trước (Live Diff)'}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5 whitespace-nowrap">
                    {t('tracking.batchModal.step2Sub') || 'Có thể bỏ tích từng lô ngoại lệ ngay bên dưới trước khi xác nhận'}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-slate-900 text-white font-mono text-[11px] font-semibold whitespace-nowrap shrink-0">
                  {t('tracking.batchModal.lotCount', { active: activeLotIds.size, total: items.length }) || `${activeLotIds.size} / ${items.length} lô`}
                </span>
              </div>

              {/* Filter & Search inside lots */}
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder={t('tracking.batchModal.searchLotsPlaceholder') || 'Lọc mã hàng, mã đơn trong danh sách...'}
                    value={lotSearch}
                    onChange={(e) => setLotSearch(e.target.value)}
                    className="w-full pl-7 pr-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900 font-sans"
                  />
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveLotIds(new Set(items.map((i) => i.ID_Key)))}
                    className="px-2 py-1 rounded bg-white text-slate-900 font-semibold border border-slate-200 text-[11px] shadow-xs cursor-pointer hover:bg-slate-50"
                  >
                    {t('tracking.batchModal.allLots', { count: items.length }) || `Tất cả (${items.length})`}
                  </button>
                  {assignmentStrategy === 'smart' && (stagedFiles.length > 0 || stagedUrls.length > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        const matched = new Set<string>();
                        for (const lot of items) {
                          const isMatched =
                            stagedFiles.some((f) =>
                              smartMatchFileToLot(f.name, lot.ma_hang, lot.id_ma_hang, lot.So_DatHang, lot.ID_Key)
                            ) ||
                            stagedUrls.some((u) =>
                              smartMatchFileToLot(u.name, lot.ma_hang, lot.id_ma_hang, lot.So_DatHang, lot.ID_Key)
                            );
                          if (isMatched) matched.add(lot.ID_Key);
                        }
                        setActiveLotIds(matched);
                      }}
                      className="px-2 py-1 rounded bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200 text-[11px] cursor-pointer hover:bg-emerald-100 whitespace-nowrap"
                    >{t('tracking.batchModal.onlyMatchedLots') || 'Chỉ lô khớp'}</button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveLotIds(new Set())}
                    className="px-2 py-1 rounded text-slate-600 hover:text-slate-900 border border-slate-200 text-[11px] cursor-pointer hover:bg-slate-50"
                  >{t('tracking.batchModal.deselect') || 'Bỏ chọn'}</button>
                </div>
              </div>
            </div>

            {/* Full-height Scrollable Lot List with Real-time Diff Badges */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {items
                .filter((item) => {
                  if (!lotSearch.trim()) return true;
                  const q = lotSearch.toLowerCase();
                  return (
                    item.ma_hang?.toLowerCase().includes(q) ||
                    item.so_dat_hang?.toLowerCase().includes(q) ||
                    item.ID_Key?.toLowerCase().includes(q)
                  );
                })
                .map((lot) => {
                  const isChecked = activeLotIds.has(lot.ID_Key);
                  const patch = candidatePatchMap.get(lot.ID_Key) || {};
                  const diffs = computeLotDiff(lot, patch);
                  const isSmartActive = assignmentStrategy === 'smart' && (stagedFiles.length > 0 || stagedUrls.length > 0);
                  const isMatchedToFiles = isSmartActive && (
                    stagedFiles.some((f) =>
                      smartMatchFileToLot(f.name, lot.ma_hang, lot.id_ma_hang, lot.So_DatHang, lot.ID_Key)
                    ) ||
                    stagedUrls.some((u) =>
                      smartMatchFileToLot(u.name, lot.ma_hang, lot.id_ma_hang, lot.So_DatHang, lot.ID_Key)
                    )
                  );

                  return (
                    <div
                      key={lot.ID_Key}
                      className={`p-2.5 rounded-lg border transition ${isChecked
                          ? 'bg-white border-slate-200 shadow-sm'
                          : 'bg-slate-100/60 border-slate-200 opacity-60'
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2 cursor-pointer min-w-0">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              const next = new Set(activeLotIds);
                              if (e.target.checked) next.add(lot.ID_Key);
                              else next.delete(lot.ID_Key);
                              setActiveLotIds(next);
                            }}
                            className="w-3.5 h-3.5 accent-slate-900 rounded cursor-pointer shrink-0"
                          />
                          <span className="font-mono text-[11px] font-bold text-slate-800">{lot.ID_Key}</span>
                          <span className="font-bold text-xs text-slate-900">{lot.ma_hang}</span>
                          {lot.phong_sx && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">{lot.phong_sx}</span>
                          )}
                          {isSmartActive && (
                            isMatchedToFiles ? (
                              <span className="px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold flex items-center gap-0.5 shrink-0">
                                {t('tracking.batchModal.fileMatched') || '✓ Khớp file'}
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-400 text-[10px] shrink-0">
                                {t('tracking.batchModal.fileUnmatched') || 'Chưa khớp'}
                              </span>
                            )
                          )}
                        </label>
                        <span className="text-[10.5px] font-medium text-slate-500 shrink-0">{lot.TrangThai || '—'}</span>
                      </div>

                      {/* Live Diff Badges */}
                      {isChecked && (
                        <div className="mt-1.5 pl-5 flex flex-wrap gap-1">
                          {diffs.length > 0 ? (
                            diffs.map((d, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200 text-[10px]"
                              >
                                <span className="text-slate-500">{d.label}:</span>
                                <span className="line-through text-slate-400">{d.from}</span>
                                <span>→</span>
                                <strong className="text-slate-900">{d.to}</strong>
                              </span>
                            ))
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">
                              {t('tracking.batchModal.noChanges') || '— Chưa có thông số thay đổi'}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>

        {/* 3. Modal Sticky Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>
              {t('tracking.batchModal.summaryUpdating', { fields: `${selectedFieldKeys.size} ${t('tracking.batchModal.tabs.technical') || 'thông số'}`, lots: `${activeLotIds.size} ${t('common.units.lots') || 'lô'}` }) || `Đang chọn cập nhật ${selectedFieldKeys.size} thông số/tài liệu đồng bộ cho ${activeLotIds.size} lô (Không yêu cầu Audit Trail).`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium text-xs transition cursor-pointer"
            >{t('common.cancel') || 'Hủy'}</button>
            <button
              type="button"
              disabled={activeLotIds.size === 0 || totalModificationsCount === 0}
              onClick={handleConfirmSubmit}
              className="px-5 py-2 rounded-lg bg-[#111827] hover:bg-slate-800 text-white font-semibold text-xs shadow-sm transition flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Check size={14} />
              <span>{t('tracking.batchModal.confirmUpdate', { count: candidatePatchMap.size }) || `Xác nhận (${candidatePatchMap.size} lô)`}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

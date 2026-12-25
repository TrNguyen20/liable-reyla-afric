import type { Role } from '@/lib/dynamo-auth';
import type { QTItem } from '@/lib/dynamo-data';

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
  { key: 'ncc_tatus', label: 'NCC Tiến độ', category: 'vendor_qc', type: 'select', options: ['', 'WAIT', 'HEAT', 'TRANSIT', 'DONE'] },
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

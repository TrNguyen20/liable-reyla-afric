import type { Workshop } from '@/lib/dynamo-data';
import type { Logistics, QcState } from '@/lib/dynamo-rules';

export type Focus = 'overdue' | 'due_soon' | 'est_due' | 'sync_failed' | 'no_qc' | 'qc_fail' | 'open' | 'stocked';

export const FOCUS: { key: Focus; label: string; tone: string }[] = [
  { key: 'overdue', label: 'Lô quá hạn', tone: 'border-destructive/60 bg-destructive/15 text-destructive' },
  { key: 'due_soon', label: 'Cận hạn 48h', tone: 'border-warning/60 bg-warning/15 text-warning' },
  { key: 'open', label: 'Lô đang mở', tone: 'border-info/60 bg-info/15 text-info' },
  { key: 'stocked', label: 'Đã hoàn tất', tone: 'border-run/60 bg-run/15 text-run' },
  { key: 'est_due', label: 'Hạn trả ước tính', tone: 'border-border bg-secondary text-muted-foreground' },
  { key: 'sync_failed', label: 'Ghi Sheet lỗi', tone: 'border-warning/60 bg-warning/15 text-warning' },
  { key: 'no_qc', label: 'Nhập kho chưa QC', tone: 'border-info/60 bg-info/15 text-info' },
  { key: 'qc_fail', label: 'QC không đạt', tone: 'border-destructive/60 bg-destructive/15 text-destructive' },
];

export const PAGE_SIZES = [30, 50, 100, 200, 500, 1000];
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const DAY = 86400000;

export type SortField =
  | 'ID_Key'
  | 'So_DatHang'
  | 'so_dat_hang'
  | 'phong_sx'
  | 'ma_hang'
  | 'ngay_tao'
  | 'nguoi_tao'
  | 'quoc_gia'
  | 'doi_tuong_hang'
  | 'id_ma_hang'
  | 'vat_lieu'
  | 'do_cung'
  | 'kich_thuoc_sp'
  | 'so_luong'
  | 'kg_lot'
  | 'kg_Lot'
  | 'don_vi_tinh'
  | 'so_luong_tinh'
  | 'don_gia'
  | 'thanh_tien'
  | 'cty_QT'
  | 'cty_qt'
  | 'trang_thai'
  | 'TrangThai'
  | 'ten_file_dat_hang'
  | 'ghi_chu_khi_gui'
  | 'qc'
  | 'ngay_gui_QT'
  | 'ngay_gui_qt'
  | 'han_tra'
  | 'ghi_chu'
  | 'ncc_ngay_qt'
  | 'ncc_ngay_tra_qt'
  | 'ncc_id_lot_qt'
  | 'ncc_name_qt'
  | 'ncc_giando'
  | 'ncc_ket_qua_hrc'
  | 'ncc_ket_qua_qc'
  | 'ncc_don_gia'
  | 'ncc_tatus'
  | 'ncc_thongtinkhac1'
  | 'ncc_thongtinkhac2'
  | 'ncc_file1';

export type SortDirection = 'asc' | 'desc';

export type ColumnKey =
  | 'checkbox'
  | 'ma_hang'
  | 'ngay_tao'
  | 'nguoi_tao'
  | 'quoc_gia'
  | 'phong_sx'
  | 'doi_tuong_hang'
  | 'id_ma_hang'
  | 'so_luong'
  | 'vat_lieu'
  | 'do_cung'
  | 'kich_thuoc_sp'
  | 'kg_lot'
  | 'don_vi_tinh'
  | 'so_luong_tinh'
  | 'don_gia'
  | 'thanh_tien'
  | 'ty_gia'
  | 'ngay_gui_qt'
  | 'cty_qt'
  | 'trang_thai'
  | 'so_dat_hang'
  | 'ten_file_dat_hang'
  | 'ghi_chu_khi_gui'
  | 'ncc_ngay_qt'
  | 'ncc_ngay_tra_qt'
  | 'ncc_id_lot_qt'
  | 'ncc_name_qt'
  | 'ncc_giando'
  | 'ncc_ket_qua_hrc'
  | 'ncc_ket_qua_qc'
  | 'ncc_don_gia'
  | 'ncc_tatus'
  | 'ncc_thongtinkhac1'
  | 'ncc_thongtinkhac2'
  | 'ncc_file1'
  | 'ticket'
  | 'ID_Key'
  | 'So_DatHang'
  | 'kg_Lot'
  | 'cty_QT'
  | 'TrangThai'
  | 'qc'
  | 'ngay_gui_QT'
  | 'han_tra'
  | 'ghi_chu';

export type ColumnView = 'ALL' | 'DOCS' | 'TECH' | 'COMM' | 'VENDOR_QC' | 'CUSTOM';

export const VIEW_SPEC_KEYS: Record<ColumnView, { label: string; shortLabel: string; desc: string }> = {
  ALL: { label: 'tracking.views.all', shortLabel: 'tracking.views.allShort', desc: 'tracking.views.allDesc' },
  DOCS: { label: 'tracking.views.docs', shortLabel: 'tracking.views.docsShort', desc: 'tracking.views.docsDesc' },
  TECH: { label: 'tracking.views.tech', shortLabel: 'tracking.views.techShort', desc: 'tracking.views.techDesc' },
  COMM: { label: 'tracking.views.comm', shortLabel: 'tracking.views.commShort', desc: 'tracking.views.commDesc' },
  VENDOR_QC: { label: 'tracking.views.vendor', shortLabel: 'tracking.views.vendorShort', desc: 'tracking.views.vendorDesc' },
  CUSTOM: { label: 'tracking.views.custom', shortLabel: 'tracking.views.customShort', desc: 'tracking.views.customDesc' },
};

export const COLUMN_VIEW_SPECS: Record<ColumnView, { label: string; shortLabel: string; description: string }> = {
  ALL: {
    label: 'Tất cả cột (36)',
    shortLabel: 'Tất cả (36)',
    description: 'Toàn bộ 36 cột từ Google Sheets mới',
  },
  DOCS: {
    label: 'Hình 0: 📎 Tài liệu & File đính kèm',
    shortLabel: '📎 Tài liệu',
    description: 'Hồ sơ bản vẽ, file đơn đặt hàng PO, giản đồ nhiệt, file đính kèm NCC và phiếu A4',
  },
  TECH: {
    label: 'Hình 1: Kỹ thuật',
    shortLabel: '⚙️ Kỹ thuật',
    description: 'Mã bản vẽ, vật liệu, độ cứng, quy cách, số lượng, khối lượng kg',
  },
  COMM: {
    label: 'Hình 2: Đơn giá & PO',
    shortLabel: '🏷️ Đơn giá & PO',
    description: 'Đơn giá, thành tiền, ngày gửi, hạn trả, đơn hàng PO, đối tác',
  },
  VENDOR_QC: {
    label: 'Hình 3: NCC Ghi',
    shortLabel: '🖋️ NCC Ghi',
    description: 'Hạn trả NCC, mã mẻ lò, giản đồ nhiệt, đo HRC, nghiệm thu QC, báo giá',
  },
  CUSTOM: {
    label: 'Hình 4: ⭐ Tùy chỉnh (Cá nhân)',
    shortLabel: '⭐ Tùy chỉnh',
    description: 'Cấu hình cột tùy biến theo nhu cầu cá nhân lưu trên trình duyệt',
  },
};

export function isColumnVisibleInView(colKey: string, view: ColumnView): boolean {
  if (colKey === 'checkbox' || colKey === 'ma_hang' || colKey === 'ticket') {
    return true;
  }

  if (view === 'ALL' || view === 'CUSTOM') return true;

  if (view === 'DOCS') {
    return [
      'phong_sx',
      'id_ma_hang',
      'so_dat_hang',
      'So_DatHang',
      'ten_file_dat_hang',
      'ncc_giando',
      'ncc_file1',
      'ncc_name_qt',
      'ghi_chu_khi_gui',
      'ghi_chu',
    ].includes(colKey);
  }

  if (view === 'TECH') {
    return [
      'ngay_tao',
      'nguoi_tao',
      'quoc_gia',
      'phong_sx',
      'doi_tuong_hang',
      'id_ma_hang',
      'so_luong',
      'vat_lieu',
      'do_cung',
      'kich_thuoc_sp',
      'kg_Lot',
      'kg_lot',
      'don_vi_tinh',
      'so_luong_tinh',
    ].includes(colKey);
  }

  if (view === 'COMM') {
    return [
      'phong_sx',
      'don_gia',
      'thanh_tien',
      'ty_gia',
      'ngay_gui_qt',
      'ngay_gui_QT',
      'cty_qt',
      'cty_QT',
      'trang_thai',
      'TrangThai',
      'han_tra',
      'so_dat_hang',
      'So_DatHang',
      'ten_file_dat_hang',
      'ghi_chu_khi_gui',
      'ghi_chu',
    ].includes(colKey);
  }

  if (view === 'VENDOR_QC') {
    return [
      'cty_qt',
      'cty_QT',
      'ncc_ngay_qt',
      'ncc_ngay_tra_qt',
      'ncc_id_lot_qt',
      'ncc_name_qt',
      'ncc_giando',
      'ncc_ket_qua_hrc',
      'ncc_ket_qua_qc',
      'ncc_don_gia',
      'ncc_tatus',
      'ncc_thongtinkhac1',
      'ncc_thongtinkhac2',
      'ncc_file1',
    ].includes(colKey);
  }

  return true;
}

export const ACTIVE_GRID_COLUMNS: ColumnKey[] = [
  'checkbox',
  'ma_hang',
  'ngay_tao',
  'nguoi_tao',
  'quoc_gia',
  'phong_sx',
  'doi_tuong_hang',
  'id_ma_hang',
  'so_luong',
  'vat_lieu',
  'do_cung',
  'kich_thuoc_sp',
  'kg_lot',
  'don_vi_tinh',
  'so_luong_tinh',
  'don_gia',
  'thanh_tien',
  'ty_gia',
  'ngay_gui_qt',
  'cty_qt',
  'trang_thai',
  'so_dat_hang',
  'ten_file_dat_hang',
  'ghi_chu_khi_gui',
  'ncc_ngay_qt',
  'ncc_ngay_tra_qt',
  'ncc_id_lot_qt',
  'ncc_name_qt',
  'ncc_giando',
  'ncc_ket_qua_hrc',
  'ncc_ket_qua_qc',
  'ncc_don_gia',
  'ncc_tatus',
  'ncc_thongtinkhac1',
  'ncc_thongtinkhac2',
  'ncc_file1',
  'ticket',
];

export type TableDensity = 'compact' | 'normal';

export const DEFAULT_COL_WIDTHS: Record<ColumnKey, number> = {
  checkbox: 40,
  ma_hang: 130,
  ngay_tao: 145,
  nguoi_tao: 100,
  quoc_gia: 105,
  phong_sx: 110,
  doi_tuong_hang: 105,
  id_ma_hang: 165,
  so_luong: 70,
  vat_lieu: 105,
  do_cung: 110,
  kich_thuoc_sp: 125,
  kg_lot: 70,
  don_vi_tinh: 70,
  so_luong_tinh: 80,
  don_gia: 90,
  thanh_tien: 110,
  ty_gia: 60,
  ngay_gui_qt: 115,
  cty_qt: 115,
  trang_thai: 130,
  so_dat_hang: 140,
  ten_file_dat_hang: 100,
  ghi_chu_khi_gui: 140,
  ncc_ngay_qt: 115,
  ncc_ngay_tra_qt: 115,
  ncc_id_lot_qt: 110,
  ncc_name_qt: 110,
  ncc_giando: 135,
  ncc_ket_qua_hrc: 120,
  ncc_ket_qua_qc: 175,
  ncc_don_gia: 115,
  ncc_tatus: 145,
  ncc_thongtinkhac1: 125,
  ncc_thongtinkhac2: 125,
  ncc_file1: 125,
  ticket: 64,
  ID_Key: 130,
  So_DatHang: 120,
  kg_Lot: 70,
  cty_QT: 125,
  TrangThai: 110,
  qc: 100,
  ngay_gui_QT: 115,
  han_tra: 115,
  ghi_chu: 165,
};

// Minimum content-aware widths: prevents columns from collapsing below title/icon/cell content
export const MIN_COL_WIDTHS: Record<ColumnKey, number> = {
  checkbox: 40,
  ma_hang: 110,
  ngay_tao: 110,
  nguoi_tao: 70,
  quoc_gia: 70,
  phong_sx: 70,
  doi_tuong_hang: 80,
  id_ma_hang: 110,
  so_luong: 60,
  vat_lieu: 100,
  do_cung: 100,
  kich_thuoc_sp: 90,
  kg_lot: 60,
  don_vi_tinh: 50,
  so_luong_tinh: 60,
  don_gia: 70,
  thanh_tien: 80,
  ty_gia: 50,
  ngay_gui_qt: 110,
  cty_qt: 105,
  trang_thai: 115,
  so_dat_hang: 110,
  ten_file_dat_hang: 70,
  ghi_chu_khi_gui: 100,
  ncc_ngay_qt: 90,
  ncc_ngay_tra_qt: 90,
  ncc_id_lot_qt: 80,
  ncc_name_qt: 80,
  ncc_giando: 70,
  ncc_ket_qua_hrc: 70,
  ncc_ket_qua_qc: 70,
  ncc_don_gia: 70,
  ncc_tatus: 80,
  ncc_thongtinkhac1: 80,
  ncc_thongtinkhac2: 80,
  ncc_file1: 70,
  ticket: 64,
  ID_Key: 110,
  So_DatHang: 110,
  kg_Lot: 60,
  cty_QT: 100,
  TrangThai: 90,
  qc: 80,
  ngay_gui_QT: 90,
  han_tra: 90,
  ghi_chu: 100,
};

export interface TableFilterState {
  idKeySearch: string;
  orderSearch: string;
  workshops: Workshop[];
  itemSearch: string;
  materials: string[];
  hardnessSearch: string;
  missingHardnessOnly: boolean;
  qtyMin: string;
  qtyMax: string;
  kgMin: string;
  kgMax: string;
  vendors: string[];
  logistics: Logistics[];
  qcStates: QcState[];
  sendFrom: string;
  sendTo: string;
  dueFrom: string;
  dueTo: string;
  missingDueOnly: boolean;
  noteSearch: string;
  hasNoteOnly: boolean;
  overdueOnly: boolean;
  dueSoonOnly: boolean;
  openOnly: boolean;
  stockedOnly: boolean;
  noQcOnly: boolean;
  syncFailedOnly: boolean;
  createdFrom?: string;
  createdTo?: string;
  targetItemSearch?: string;
  sheetStatusSearch?: string;
  vendorQcVerdicts?: string[];
  countries?: string[];
  targetItems?: string[];
  sheetStatuses?: string[];
  vendorStatuses?: string[];
}

export const defaultFilters: TableFilterState = {
  idKeySearch: '',
  orderSearch: '',
  workshops: [],
  itemSearch: '',
  materials: [],
  hardnessSearch: '',
  missingHardnessOnly: false,
  qtyMin: '',
  qtyMax: '',
  kgMin: '',
  kgMax: '',
  vendors: [],
  logistics: [],
  qcStates: [],
  sendFrom: '',
  sendTo: '',
  dueFrom: '',
  dueTo: '',
  missingDueOnly: false,
  noteSearch: '',
  hasNoteOnly: false,
  overdueOnly: false,
  dueSoonOnly: false,
  openOnly: false,
  stockedOnly: false,
  noQcOnly: false,
  syncFailedOnly: false,
  createdFrom: '',
  createdTo: '',
  targetItemSearch: '',
  sheetStatusSearch: '',
  vendorQcVerdicts: [],
  countries: [],
  targetItems: [],
  sheetStatuses: [],
  vendorStatuses: [],
};

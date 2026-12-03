type LotMetricInput = {
  thanh_tien?: number;
  don_vi_tinh?: string;
  kg_Lot?: number;
  kg_lot?: number;
  so_luong?: number;
};

type LotPredicates<T> = {
  isDone?: (lot: T) => boolean;
  isOverdue?: (lot: T) => boolean;
  isDueSoon?: (lot: T) => boolean;
  isOpen?: (lot: T) => boolean;
};

export type LotMetrics = {
  totalLots: number;
  total: number;
  totalPcs: number;
  totalKg: number;
  doneLots: number;
  overdueLots: number;
  dueSoonLots: number;
  openLots: number;
  riskAmount: number;
};

export function aggregateDashboardTotals<T extends LotMetricInput>(lots: readonly T[]) {
  let totalCost = 0;
  let totalKg = 0;
  let totalPcs = 0;

  for (const lot of lots) {
    totalCost += lot.thanh_tien || 0;
    if (lot.don_vi_tinh === 'Kg') totalKg += lot.kg_Lot || lot.kg_lot || 0;
    else if (lot.don_vi_tinh === 'pcs') totalPcs += lot.so_luong || 0;
  }

  return { totalCost, totalKg, totalPcs };
}

export function aggregateLotMetrics<T extends LotMetricInput>(
  lots: readonly T[],
  predicates: LotPredicates<T> = {},
): LotMetrics {
  const metrics: LotMetrics = {
    totalLots: lots.length,
    total: 0,
    totalPcs: 0,
    totalKg: 0,
    doneLots: 0,
    overdueLots: 0,
    dueSoonLots: 0,
    openLots: 0,
    riskAmount: 0,
  };

  for (const lot of lots) {
    const amount = lot.thanh_tien || 0;
    metrics.total += amount;
    metrics.totalPcs += lot.so_luong || 0;
    metrics.totalKg += lot.kg_Lot || 0;

    const done = predicates.isDone?.(lot) ?? false;
    const overdue = predicates.isOverdue?.(lot) ?? false;
    if (done) metrics.doneLots++;
    if (overdue) {
      metrics.overdueLots++;
      metrics.riskAmount += amount;
    }
    if (predicates.isDueSoon?.(lot)) metrics.dueSoonLots++;
    if (predicates.isOpen?.(lot)) metrics.openLots++;
  }

  return metrics;
}

type TrackingFilterInput = {
  vat_lieu?: string | undefined;
  cty_QT?: string | undefined;
  phong_sx: string;
  quoc_gia?: string | undefined;
  doi_tuong_hang?: string | undefined;
  trang_thai?: string | undefined;
  TrangThai: string;
  ncc_ket_qua_qc?: string | undefined;
  ncc_tatus?: string | undefined;
};

type TrackingCountKeys =
  | 'ws'
  | 'mat'
  | 'ven'
  | 'log'
  | 'qc'
  | 'country'
  | 'targetItem'
  | 'sheetStatus'
  | 'vendorQc'
  | 'vendorStatus';

export type TrackingFilterData = {
  allMaterials: string[];
  allVendors: string[];
  workshops: string[];
  countriesList: string[];
  targetItemsList: string[];
  sheetStatusesList: string[];
  counts: Record<TrackingCountKeys, Record<string, number>>;
};

export function aggregateTrackingFilterData<T extends TrackingFilterInput>(
  rows: readonly T[],
  logisticsOf: (row: T) => string,
  qcOf: (row: T) => string,
): TrackingFilterData {
  const materials = new Set<string>();
  const vendors = new Set<string>();
  const workshops = new Set<string>();
  const countries = new Set<string>();
  const targetItems = new Set<string>();
  const sheetStatuses = new Set<string>();
  const counts: TrackingFilterData['counts'] = {
    ws: {},
    mat: {},
    ven: {},
    log: {},
    qc: {},
    country: {},
    targetItem: {},
    sheetStatus: {},
    vendorQc: {},
    vendorStatus: {},
  };

  const increment = (record: Record<string, number>, key: string) => {
    record[key] = (record[key] || 0) + 1;
  };

  for (const row of rows) {
    const workshop = row.phong_sx;
    workshops.add(workshop);
    increment(counts.ws, workshop);

    const vendor = String(row.cty_QT);
    if (row.cty_QT) vendors.add(vendor);
    increment(counts.ven, vendor);

    const material = row.vat_lieu || '—';
    if (row.vat_lieu && row.vat_lieu !== '—') materials.add(row.vat_lieu);
    increment(counts.mat, material);

    increment(counts.log, logisticsOf(row));
    increment(counts.qc, qcOf(row));

    const country = row.quoc_gia || 'Vietnam';
    countries.add(country);
    increment(counts.country, country);

    const targetItem = row.doi_tuong_hang || '—';
    targetItems.add(targetItem);
    increment(counts.targetItem, targetItem);

    const sheetStatus = row.trang_thai || row.TrangThai;
    sheetStatuses.add(sheetStatus);
    increment(counts.sheetStatus, sheetStatus);

    const vendorQc = row.ncc_ket_qua_qc || 'PENDING';
    increment(counts.vendorQc, vendorQc);

    const vendorStatus = row.ncc_tatus || 'WAIT';
    increment(counts.vendorStatus, vendorStatus);
  }

  return {
    allMaterials: Array.from(materials).sort(),
    allVendors: Array.from(vendors).sort(),
    workshops: Array.from(workshops).sort(),
    countriesList: Array.from(countries).sort(),
    targetItemsList: Array.from(targetItems).sort(),
    sheetStatusesList: Array.from(sheetStatuses).sort(),
    counts,
  };
}
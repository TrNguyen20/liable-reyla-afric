import { describe, expect, it } from 'vitest';
import {
  aggregateDashboardTotals,
  aggregateLotMetrics,
  aggregateTrackingFilterData,
} from '@/lib/performance-aggregations';

describe('MES performance aggregations', () => {
  it('calculates amount, weight, quantity, and status totals in one result', () => {
    const lots = [
      { thanh_tien: 120, don_vi_tinh: 'Kg', kg_Lot: 4.5, kg_lot: 4.2, so_luong: 2, state: 'done' },
      { thanh_tien: 80, don_vi_tinh: 'pcs', kg_Lot: 0, kg_lot: 0.75, so_luong: 6, state: 'overdue' },
      { thanh_tien: 25, don_vi_tinh: 'pcs', kg_Lot: 0, kg_lot: 0, so_luong: 3, state: 'soon' },
    ];

    const dashboardTotals = aggregateDashboardTotals(lots);
    const result = aggregateLotMetrics(lots, {
      isDone: (lot) => lot.state === 'done',
      isOverdue: (lot) => lot.state === 'overdue',
      isDueSoon: (lot) => lot.state === 'soon',
      isOpen: (lot) => lot.state !== 'done',
    });

    expect(dashboardTotals).toEqual({ totalCost: 225, totalKg: 4.5, totalPcs: 9 });
    expect(result).toEqual({
      totalLots: 3,
      total: 225,
      totalKg: 4.5,
      totalPcs: 11,
      doneLots: 1,
      overdueLots: 1,
      dueSoonLots: 1,
      openLots: 2,
      riskAmount: 80,
    });
  });

  it('extracts distinct tracking filters and badge counts together', () => {
    const rows = [
      {
        vat_lieu: 'SKD11', cty_QT: 'Vendor A', phong_sx: 'PIN', quoc_gia: 'Vietnam',
        doi_tuong_hang: 'PIN', trang_thai: 'Đã tạo', TrangThai: 'Đã nhập kho',
        ncc_ket_qua_qc: 'PASS', ncc_tatus: 'DONE', logistics: 'STOCKED', qc: 'PASS',
      },
      {
        vat_lieu: 'SKD11', cty_QT: 'Vendor A', phong_sx: 'INSERT', quoc_gia: 'Japan',
        doi_tuong_hang: 'INSERT', trang_thai: '', TrangThai: 'Đang tại Vendor',
        ncc_ket_qua_qc: undefined, ncc_tatus: undefined, logistics: 'TRANSIT', qc: 'PENDING',
      },
    ];

    const result = aggregateTrackingFilterData(
      rows,
      (row) => row.logistics,
      (row) => row.qc,
    );

    expect(result.allMaterials).toEqual(['SKD11']);
    expect(result.allVendors).toEqual(['Vendor A']);
    expect(result.workshops).toEqual(['INSERT', 'PIN']);
    expect(result.countriesList).toEqual(['Japan', 'Vietnam']);
    expect(result.targetItemsList).toEqual(['INSERT', 'PIN']);
    expect(result.sheetStatusesList).toEqual(['Đang tại Vendor', 'Đã tạo']);
    expect(result.counts.ws).toEqual({ PIN: 1, INSERT: 1 });
    expect(result.counts.ven).toEqual({ 'Vendor A': 2 });
    expect(result.counts.log).toEqual({ STOCKED: 1, TRANSIT: 1 });
    expect(result.counts.vendorQc).toEqual({ PASS: 1, PENDING: 1 });
  });
});
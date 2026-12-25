import { describe, it, expect } from 'vitest';
import {
  VENDOR_STATUS_OPTIONS,
  VENDOR_QC_VERDICT_OPTIONS,
  normalizeVendorQcVerdict,
  normalizeVendorStatus,
} from '@/hooks/use-tracking-filters';

describe('Rule 10 Status & QC Verdict Normalization (TDD)', () => {
  it('TC-R10-01: VENDOR_STATUS_OPTIONS includes all 4 Rule 10 statuses including TRANSIT', () => {
    expect(VENDOR_STATUS_OPTIONS).toEqual(['WAIT', 'HEAT', 'TRANSIT', 'DONE']);
    expect(VENDOR_STATUS_OPTIONS).toContain('TRANSIT');
  });

  it('TC-R10-02: VENDOR_QC_VERDICT_OPTIONS excludes legacy PENDING', () => {
    expect(VENDOR_QC_VERDICT_OPTIONS).toEqual(['PASS', 'FAIL', 'UNSET']);
    expect(VENDOR_QC_VERDICT_OPTIONS).not.toContain('PENDING');
  });

  it('TC-R10-03: normalizeVendorQcVerdict maps legacy PENDING and empty values to UNSET', () => {
    expect(normalizeVendorQcVerdict('PASS')).toBe('PASS');
    expect(normalizeVendorQcVerdict('FAIL')).toBe('FAIL');
    expect(normalizeVendorQcVerdict('PENDING')).toBe('UNSET');
    expect(normalizeVendorQcVerdict('UNSET')).toBe('UNSET');
    expect(normalizeVendorQcVerdict('')).toBe('UNSET');
    expect(normalizeVendorQcVerdict(null)).toBe('UNSET');
    expect(normalizeVendorQcVerdict(undefined)).toBe('UNSET');
  });

  it('TC-R10-04: normalizeVendorStatus preserves all 4 statuses and defaults empty to WAIT', () => {
    expect(normalizeVendorStatus('WAIT')).toBe('WAIT');
    expect(normalizeVendorStatus('HEAT')).toBe('HEAT');
    expect(normalizeVendorStatus('TRANSIT')).toBe('TRANSIT');
    expect(normalizeVendorStatus('DONE')).toBe('DONE');
    expect(normalizeVendorStatus('')).toBe('WAIT');
    expect(normalizeVendorStatus(null)).toBe('WAIT');
    expect(normalizeVendorStatus(undefined)).toBe('WAIT');
  });
});

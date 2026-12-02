import { describe, expect, it } from 'vitest';
import { fmtCompact, fmtGwei, fmtPct, fmtPrice, fmtUsdCompact, shortHash, timeAgo, clsDelta } from '../src/lib/format';

describe('format', () => {
  it('formats prices with adaptive precision', () => {
    expect(fmtPrice(97412.1)).toBe('97,412.10');
    expect(fmtPrice(3.5123)).toBe('3.512');
    expect(fmtPrice(0.081234)).toBe('0.08123');
    expect(fmtPrice(undefined)).toBe('—');
  });
  it('formats percents with sign and no negative zero', () => {
    expect(fmtPct(1.234)).toBe('+1.23%');
    expect(fmtPct(-0.4)).toBe('-0.40%');
    expect(fmtPct(-0.001, 1)).toBe('0.0%');
    expect(fmtPct(NaN)).toBe('—');
  });
  it('formats compact numbers', () => {
    expect(fmtCompact(2_070_355_476_249)).toBe('2.07T');
    expect(fmtCompact(7_640_982_546)).toBe('7.64B');
    expect(fmtCompact(-12_300_000, 1)).toBe('-12.3M');
    expect(fmtUsdCompact(1_500)).toBe('$1.50K');
    expect(fmtUsdCompact(-2_000_000)).toBe('-$2.00M');
  });
  it('formats misc', () => {
    expect(fmtGwei(184_000_000n)).toBe('0.184 gwei');
    expect(fmtGwei(12_500_000_000)).toBe('12.50 gwei');
    expect(timeAgo(0, 45_000)).toBe('45s');
    expect(timeAgo(0, 3 * 3600_000)).toBe('3h');
    expect(shortHash('0x1234567890abcdef')).toBe('0x1234…cdef');
    expect(clsDelta(1)).toBe('up');
    expect(clsDelta(-1)).toBe('down');
    expect(clsDelta(0)).toBe('flat');
  });
});

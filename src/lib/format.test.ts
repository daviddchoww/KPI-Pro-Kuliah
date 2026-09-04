import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime, formatPercent, formatRupiah, formatScore } from './format';

describe('formatRupiah', () => {
  it('memformat dengan pemisah ribuan titik dan tanpa desimal', () => {
    expect(formatRupiah(150000000)).toBe('Rp 150.000.000');
  });

  it('membulatkan nilai desimal', () => {
    expect(formatRupiah(5000000.6)).toBe('Rp 5.000.001');
  });
});

describe('formatDate', () => {
  it('memformat tanggal ISO ke DD/MM/YYYY', () => {
    expect(formatDate('2025-06-30')).toBe('30/06/2025');
  });

  it('mengembalikan "-" untuk nilai kosong', () => {
    expect(formatDate(null)).toBe('-');
    expect(formatDate(undefined)).toBe('-');
  });
});

describe('formatPercent', () => {
  it('membulatkan dan menambahkan tanda %', () => {
    expect(formatPercent(37.4)).toBe('37%');
    expect(formatPercent(37.5)).toBe('38%');
  });
});

describe('formatDateTime', () => {
  it('memformat tanggal ISO ke DD/MM/YYYY HH:mm', () => {
    expect(formatDateTime('2025-01-15T10:30:00.000Z')).toMatch(/^15\/01\/2025 \d{2}:\d{2}$/);
  });

  it('mengembalikan "-" untuk nilai kosong', () => {
    expect(formatDateTime(null)).toBe('-');
    expect(formatDateTime(undefined)).toBe('-');
  });
});

describe('formatScore', () => {
  it('membulatkan ke 1 desimal', () => {
    expect(formatScore(96)).toBe('96.0');
    expect(formatScore(93.333333)).toBe('93.3');
  });
});

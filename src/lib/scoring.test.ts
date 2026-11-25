import { describe, expect, it } from 'vitest';
import type { CriteriaScore } from '@/data/types';
import { averageScore, computePhaseProgress, computeProjectScore, computeTotalScore, getRating } from './scoring';

function score(nilai: number): CriteriaScore {
  return { criteriaId: crypto.randomUUID(), nilai, catatan: '' };
}

describe('computeTotalScore', () => {
  it('menghitung rata-rata dari seluruh kriteria yang dinilai', () => {
    const scores = [score(100), score(90), score(80)];
    expect(computeTotalScore(scores)).toBeCloseTo(90, 10);
  });

  it('menyimpan presisi penuh, tidak dibulatkan', () => {
    const scores = [score(100), score(90), score(90)];
    expect(computeTotalScore(scores)).toBeCloseTo(280 / 3, 10);
  });

  it('mengembalikan 0 jika tidak ada kriteria aktif', () => {
    expect(computeTotalScore([])).toBe(0);
  });
});

describe('getRating', () => {
  it('>= 90 adalah Top Performer', () => {
    expect(getRating(90)).toBe('Top Performer');
    expect(getRating(100)).toBe('Top Performer');
  });

  it('70-89 adalah Average', () => {
    expect(getRating(70)).toBe('Average');
    expect(getRating(89.9)).toBe('Average');
  });

  it('< 70 adalah Need Improvement', () => {
    expect(getRating(69.9)).toBe('Need Improvement');
    expect(getRating(0)).toBe('Need Improvement');
  });
});

describe('averageScore', () => {
  it('menghitung rata-rata array angka', () => {
    expect(averageScore([80, 90, 100])).toBeCloseTo(90, 10);
  });

  it('mengembalikan 0 untuk array kosong', () => {
    expect(averageScore([])).toBe(0);
  });
});

describe('computePhaseProgress', () => {
  it('menghitung rata-rata tertimbang berdasarkan bobot', () => {
    const phases = [
      { bobot: 40, progress: 70 },
      { bobot: 40, progress: 50 },
      { bobot: 20, progress: 0 },
    ];
    expect(computePhaseProgress(phases)).toBeCloseTo(48, 10);
  });

  it('mengembalikan 0 jika total bobot 0', () => {
    expect(computePhaseProgress([])).toBe(0);
  });
});

describe('computeProjectScore', () => {
  it('rata-rata biasa dari tahapan yang sudah bernilai (tanpa bobot)', () => {
    const phases = [
      { bobot: 70, nilai: 90 },
      { bobot: 30, nilai: 70 },
    ];
    expect(computeProjectScore(phases)).toBe(80);
  });

  it('tahapan yang belum bernilai tidak dihitung', () => {
    const phases = [
      { bobot: 40, nilai: 88 },
      { bobot: 40, nilai: null },
      { bobot: 20, nilai: 72 },
    ];
    expect(computeProjectScore(phases)).toBe(80);
  });

  it('null bila belum ada tahapan bernilai', () => {
    expect(computeProjectScore([])).toBeNull();
    expect(computeProjectScore([{ nilai: null }])).toBeNull();
  });
});

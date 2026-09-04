import type { CriteriaScore, Rating } from '@/data/types';

export const RATING_THRESHOLDS = {
  topPerformer: 90,
  average: 70,
} as const;

/**
 * totalScore = rata-rata nilai dari seluruh kriteria aktif yang dinilai.
 * `scores` merepresentasikan kriteria yang aktif pada saat penilaian dibuat —
 * kriteria yang nonaktif tidak dimasukkan ke `scores` oleh form penilaian.
 * Nilai disimpan presisi penuh (bukan dibulatkan); pembulatan 1 desimal
 * hanya dilakukan saat tampilan (lihat lib/format.ts -> formatScore).
 */
export function computeTotalScore(scores: CriteriaScore[]): number {
  if (scores.length === 0) return 0;
  const sum = scores.reduce((total, score) => total + score.nilai, 0);
  return sum / scores.length;
}

export function getRating(totalScore: number): Rating {
  if (totalScore >= RATING_THRESHOLDS.topPerformer) return 'Top Performer';
  if (totalScore >= RATING_THRESHOLDS.average) return 'Average';
  return 'Need Improvement';
}

export function averageScore(scores: number[]): number {
  if (scores.length === 0) return 0;
  return scores.reduce((total, score) => total + score, 0) / scores.length;
}

/**
 * Progress Tahapan project = sum(bobot x progress) / sum(bobot).
 * Berbeda dari Project.completionRate, lihat spec bagian 18 poin 2.
 */
export function computePhaseProgress(phases: { bobot: number; progress: number }[]): number {
  const totalBobot = phases.reduce((total, phase) => total + phase.bobot, 0);
  if (totalBobot === 0) return 0;
  const weighted = phases.reduce((total, phase) => total + phase.bobot * phase.progress, 0);
  return weighted / totalBobot;
}

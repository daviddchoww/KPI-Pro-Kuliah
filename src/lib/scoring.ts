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
 * Nilai project = rata-rata BIASA nilai tahapan yang sudah bernilai
 * (migrations/0019). Nilai tahapan sendiri = rata-rata nilai laporan harian
 * terkonfirmasi, dihitung database. Bobot tahapan tidak dipakai di sini;
 * tahapan tanpa nilai tidak dihitung. `null` bila belum ada yang bernilai.
 */
export function computeProjectScore(phases: { nilai: number | null }[]): number | null {
  // typeof: salinan localStorage lama (sebelum 0019) belum punya kolom nilai.
  const scored = phases.filter((phase): phase is { nilai: number } => typeof phase.nilai === 'number');
  if (scored.length === 0) return null;
  return averageScore(scored.map((phase) => phase.nilai));
}

/**
 * Progress Tahapan project = sum(bobot x progress) / sum(bobot).
 * Sejak 0019 dipakai juga sebagai Completion Rate project (tidak diinput manual).
 */
export function computePhaseProgress(phases: { bobot: number; progress: number }[]): number {
  const totalBobot = phases.reduce((total, phase) => total + phase.bobot, 0);
  if (totalBobot === 0) return 0;
  const weighted = phases.reduce((total, phase) => total + phase.bobot * phase.progress, 0);
  return weighted / totalBobot;
}

import { useShallow } from 'zustand/react/shallow';
import { averageScore, computeTotalScore, getRating } from '@/lib/scoring';
import { syncDelete, syncInsert, syncUpdate } from '@/lib/supabaseSync';
import { useKpiStore } from '@/data/store';
import { assessmentToRow } from '@/data/supabaseMappers';
import type { CriteriaScore, KpiAssessment } from '@/data/types';

// Riwayat perubahan dicatat trigger database (migrations/0013), bukan di sini.
// Catatan: untuk Karyawan, store hanya berisi penilaian miliknya sendiri
// (RLS kpi_assessments_read, migrations/0011).

export function useAssessments(): KpiAssessment[] {
  return useKpiStore((s) => s.assessments);
}

export function useAssessment(id: string | undefined): KpiAssessment | undefined {
  return useKpiStore((s) => (id ? s.assessments.find((a) => a.id === id) : undefined));
}

export function useAssessmentsByEmployee(employeeId: string | undefined): KpiAssessment[] {
  return useKpiStore(
    useShallow((s) => (employeeId ? s.assessments.filter((a) => a.employeeId === employeeId) : [])),
  );
}

/** Rata-rata totalScore seluruh penilaian karyawan. `null` bila belum pernah dinilai. */
export function useEmployeeAverageScore(employeeId: string | undefined): number | null {
  const assessments = useAssessmentsByEmployee(employeeId);
  if (assessments.length === 0) return null;
  return averageScore(assessments.map((a) => a.totalScore));
}

function normalizePeriode(periode: string): string {
  return periode.trim().toLowerCase();
}

/**
 * Sudah ada penilaian untuk karyawan + periode ini? Aturannya sama dengan
 * unique index kpi_assessments_employee_periode_key di database.
 */
export function isPeriodeTaken(employeeId: string, periode: string, excludeId?: string): boolean {
  const target = normalizePeriode(periode);
  return useKpiStore
    .getState()
    .assessments.some(
      (a) => a.id !== excludeId && a.employeeId === employeeId && normalizePeriode(a.periode) === target,
    );
}

export interface CreateAssessmentInput {
  employeeId: string;
  /** Karyawan yang sedang login. Database juga mengisinya ulang (migrations/0011). */
  penilaiId: string;
  periode: string;
  projectId: string | null;
  scores: CriteriaScore[];
  strength: string;
  weakness: string;
  recommendation: string;
}

export function createAssessment(input: CreateAssessmentInput): KpiAssessment {
  const totalScore = computeTotalScore(input.scores);
  const assessment: KpiAssessment = {
    ...input,
    periode: input.periode.trim(),
    id: crypto.randomUUID(),
    totalScore,
    rating: getRating(totalScore),
    createdAt: new Date().toISOString(),
  };
  useKpiStore.setState((s) => ({ assessments: [...s.assessments, assessment] }));
  void syncInsert('kpi_assessments', assessmentToRow(assessment));
  return assessment;
}

export type UpdateAssessmentInput = Partial<
  Omit<KpiAssessment, 'id' | 'createdAt' | 'totalScore' | 'rating' | 'penilaiId'>
>;

export function updateAssessment(id: string, patch: UpdateAssessmentInput): void {
  const before = useKpiStore.getState().assessments.find((a) => a.id === id);
  if (!before) return;

  const merged = { ...before, ...patch };
  const totalScore = computeTotalScore(merged.scores);
  const after: KpiAssessment = {
    ...merged,
    periode: merged.periode.trim(),
    totalScore,
    rating: getRating(totalScore),
  };

  useKpiStore.setState((s) => ({
    assessments: s.assessments.map((a) => (a.id === id ? after : a)),
  }));
  void syncUpdate('kpi_assessments', id, assessmentToRow(after));
}

/** Khusus Admin (policy kpi_assessments_delete, migrations/0011). */
export function deleteAssessment(id: string): void {
  useKpiStore.setState((s) => ({ assessments: s.assessments.filter((a) => a.id !== id) }));
  void syncDelete('kpi_assessments', id);
}

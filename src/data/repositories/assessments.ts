import { useShallow } from 'zustand/react/shallow';
import { logChange, logCreate, syncAuditLog } from '@/lib/audit';
import { averageScore, computeTotalScore, getRating } from '@/lib/scoring';
import { syncInsert, syncUpdate } from '@/lib/supabaseSync';
import { useKpiStore } from '@/data/store';
import { assessmentToRow } from '@/data/supabaseMappers';
import type { CriteriaScore, KpiAssessment } from '@/data/types';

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

export interface CreateAssessmentInput {
  employeeId: string;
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
    id: crypto.randomUUID(),
    totalScore,
    rating: getRating(totalScore),
    createdAt: new Date().toISOString(),
  };
  const entry = logCreate('KpiAssessment', assessment.id, 'Penilaian dibuat');

  useKpiStore.setState((s) => ({
    assessments: [...s.assessments, assessment],
    auditLog: [...s.auditLog, entry],
  }));
  syncInsert('kpi_assessments', assessmentToRow(assessment));
  syncAuditLog([entry]);
  return assessment;
}

export type UpdateAssessmentInput = Partial<
  Omit<KpiAssessment, 'id' | 'createdAt' | 'totalScore' | 'rating'>
>;

export function updateAssessment(id: string, patch: UpdateAssessmentInput): void {
  const before = useKpiStore.getState().assessments.find((a) => a.id === id);
  if (!before) return;

  const merged = { ...before, ...patch };
  const totalScore = computeTotalScore(merged.scores);
  const after: KpiAssessment = { ...merged, totalScore, rating: getRating(totalScore) };
  const changes = logChange('KpiAssessment', id, before, after);

  useKpiStore.setState((s) => ({
    assessments: s.assessments.map((a) => (a.id === id ? after : a)),
    auditLog: [...s.auditLog, ...changes],
  }));
  syncUpdate('kpi_assessments', id, assessmentToRow(after));
  syncAuditLog(changes);
}

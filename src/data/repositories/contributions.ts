import { useShallow } from 'zustand/react/shallow';
import { syncInsert, syncUpdate } from '@/lib/supabaseSync';
import { useKpiStore } from '@/data/store';
import { contributionToRow } from '@/data/supabaseMappers';
import type { Contribution } from '@/data/types';

// Riwayat perubahan dicatat trigger database (migrations/0013), bukan di sini.

export function useContributionsByProject(projectId: string | undefined): Contribution[] {
  return useKpiStore(
    useShallow((s) => (projectId ? s.contributions.filter((c) => c.projectId === projectId) : [])),
  );
}

/** Upsert persentase kontribusi seorang anggota pada sebuah project. */
export function setContribution(projectId: string, employeeId: string, persentase: number): void {
  const existing = useKpiStore
    .getState()
    .contributions.find((c) => c.projectId === projectId && c.employeeId === employeeId);

  if (!existing) {
    const contribution: Contribution = {
      id: crypto.randomUUID(),
      projectId,
      employeeId,
      persentase,
    };
    useKpiStore.setState((s) => ({ contributions: [...s.contributions, contribution] }));
    void syncInsert('contributions', contributionToRow(contribution));
    return;
  }

  const after: Contribution = { ...existing, persentase };
  useKpiStore.setState((s) => ({
    contributions: s.contributions.map((c) => (c.id === existing.id ? after : c)),
  }));
  void syncUpdate('contributions', existing.id, contributionToRow(after));
}

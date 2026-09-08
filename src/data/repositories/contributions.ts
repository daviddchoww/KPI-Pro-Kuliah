import { useShallow } from 'zustand/react/shallow';
import { logChange, logCreate, syncAuditLog } from '@/lib/audit';
import { syncInsert, syncUpdate } from '@/lib/supabaseSync';
import { useKpiStore } from '@/data/store';
import { contributionToRow } from '@/data/supabaseMappers';
import type { Contribution } from '@/data/types';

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
    const entry = logCreate('Project', projectId, 'Kontribusi ditambahkan');
    useKpiStore.setState((s) => ({
      contributions: [...s.contributions, contribution],
      auditLog: [...s.auditLog, entry],
    }));
    syncInsert('contributions', contributionToRow(contribution));
    syncAuditLog([entry]);
    return;
  }

  const after: Contribution = { ...existing, persentase };
  const changes = logChange('Project', projectId, existing, after);

  useKpiStore.setState((s) => ({
    contributions: s.contributions.map((c) => (c.id === existing.id ? after : c)),
    auditLog: [...s.auditLog, ...changes],
  }));
  syncUpdate('contributions', existing.id, contributionToRow(after));
  syncAuditLog(changes);
}

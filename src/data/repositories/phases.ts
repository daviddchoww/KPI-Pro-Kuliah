import { useShallow } from 'zustand/react/shallow';
import { logChange, logCreate, logDelete, syncAuditLog } from '@/lib/audit';
import { syncDelete, syncInsert, syncUpdate } from '@/lib/supabaseSync';
import { useKpiStore } from '@/data/store';
import { phaseToRow } from '@/data/supabaseMappers';
import type { ProjectPhase } from '@/data/types';

export function usePhasesByProject(projectId: string | undefined): ProjectPhase[] {
  return useKpiStore(
    useShallow((s) => (projectId ? s.phases.filter((p) => p.projectId === projectId) : [])),
  );
}

export function createPhase(
  projectId: string,
  input: Omit<ProjectPhase, 'id' | 'projectId'>,
): ProjectPhase {
  const phase: ProjectPhase = { ...input, id: crypto.randomUUID(), projectId };
  const entry = logCreate('ProjectPhase', phase.id, 'Tahapan dibuat');

  useKpiStore.setState((s) => ({
    phases: [...s.phases, phase],
    auditLog: [...s.auditLog, entry],
  }));
  syncInsert('project_phases', phaseToRow(phase));
  syncAuditLog([entry]);
  return phase;
}

export function updatePhase(id: string, patch: Partial<Omit<ProjectPhase, 'id' | 'projectId'>>): void {
  const before = useKpiStore.getState().phases.find((p) => p.id === id);
  if (!before) return;
  const after: ProjectPhase = { ...before, ...patch };
  const changes = logChange('ProjectPhase', id, before, after);

  useKpiStore.setState((s) => ({
    phases: s.phases.map((p) => (p.id === id ? after : p)),
    auditLog: [...s.auditLog, ...changes],
  }));
  syncUpdate('project_phases', id, phaseToRow(after));
  syncAuditLog(changes);
}

export function deletePhase(id: string): void {
  const entry = logDelete('ProjectPhase', id, 'Tahapan dihapus');
  useKpiStore.setState((s) => ({
    phases: s.phases.filter((p) => p.id !== id),
    auditLog: [...s.auditLog, entry],
  }));
  syncDelete('project_phases', id);
  syncAuditLog([entry]);
}

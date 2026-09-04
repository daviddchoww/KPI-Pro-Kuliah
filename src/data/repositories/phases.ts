import { useShallow } from 'zustand/react/shallow';
import { logChange, logCreate, logDelete } from '@/lib/audit';
import { useKpiStore } from '@/data/store';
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
  useKpiStore.setState((s) => ({
    phases: [...s.phases, phase],
    auditLog: [...s.auditLog, logCreate('ProjectPhase', phase.id, 'Tahapan dibuat')],
  }));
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
}

export function deletePhase(id: string): void {
  useKpiStore.setState((s) => ({
    phases: s.phases.filter((p) => p.id !== id),
    auditLog: [...s.auditLog, logDelete('ProjectPhase', id, 'Tahapan dihapus')],
  }));
}

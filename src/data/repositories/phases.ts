import { useShallow } from 'zustand/react/shallow';
import { syncDelete, syncInsert, syncUpdate } from '@/lib/supabaseSync';
import { useKpiStore } from '@/data/store';
import { phaseToRow } from '@/data/supabaseMappers';
import type { ProjectPhase } from '@/data/types';

// Riwayat perubahan dicatat trigger database (migrations/0013), bukan di sini.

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
  useKpiStore.setState((s) => ({ phases: [...s.phases, phase] }));
  void syncInsert('project_phases', phaseToRow(phase));
  return phase;
}

export function updatePhase(id: string, patch: Partial<Omit<ProjectPhase, 'id' | 'projectId'>>): void {
  const before = useKpiStore.getState().phases.find((p) => p.id === id);
  if (!before) return;
  const after: ProjectPhase = { ...before, ...patch };

  useKpiStore.setState((s) => ({
    phases: s.phases.map((p) => (p.id === id ? after : p)),
  }));
  void syncUpdate('project_phases', id, phaseToRow(after));
}

export function deletePhase(id: string): void {
  useKpiStore.setState((s) => ({ phases: s.phases.filter((p) => p.id !== id) }));
  void syncDelete('project_phases', id);
}

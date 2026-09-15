import { useShallow } from 'zustand/react/shallow';
import { logCreate, syncAuditLog } from '@/lib/audit';
import { syncInsert } from '@/lib/supabaseSync';
import { useKpiStore } from '@/data/store';
import { manHourToRow } from '@/data/supabaseMappers';
import type { ManHourEntry } from '@/data/types';

export function useManHoursByProject(projectId: string | undefined): ManHourEntry[] {
  return useKpiStore(
    useShallow((s) =>
      projectId
        ? s.manHours
            .filter((m) => m.projectId === projectId)
            .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
        : [],
    ),
  );
}

export function createManHour(
  projectId: string,
  input: Omit<ManHourEntry, 'id' | 'projectId'>,
): ManHourEntry {
  const entry: ManHourEntry = { ...input, id: crypto.randomUUID(), projectId };
  const auditEntry = logCreate('ManHour', entry.id, 'Jam kerja ditambahkan');

  useKpiStore.setState((s) => ({
    manHours: [...s.manHours, entry],
    auditLog: [...s.auditLog, auditEntry],
  }));
  syncInsert('man_hours', manHourToRow(entry));
  syncAuditLog([auditEntry]);
  return entry;
}

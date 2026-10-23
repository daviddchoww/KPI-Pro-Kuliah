import { useShallow } from 'zustand/react/shallow';
import { syncInsert } from '@/lib/supabaseSync';
import { useKpiStore } from '@/data/store';
import { manHourToRow } from '@/data/supabaseMappers';
import type { ManHourEntry } from '@/data/types';

// Riwayat perubahan dicatat trigger database (migrations/0013), bukan di sini.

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
  useKpiStore.setState((s) => ({ manHours: [...s.manHours, entry] }));
  void syncInsert('man_hours', manHourToRow(entry));
  return entry;
}

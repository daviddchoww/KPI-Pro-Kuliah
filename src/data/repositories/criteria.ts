import { useShallow } from 'zustand/react/shallow';
import { syncDelete, syncInsert, syncUpdate } from '@/lib/supabaseSync';
import { useKpiStore } from '@/data/store';
import { criteriaToRow } from '@/data/supabaseMappers';
import type { CriteriaType, KpiCriteria } from '@/data/types';

// Riwayat perubahan dicatat trigger database (migrations/0013), bukan di sini.

export function useCriteria(): KpiCriteria[] {
  return useKpiStore(useShallow((s) => [...s.criteria].sort((a, b) => a.urutan - b.urutan)));
}

export function useActiveCriteria(tipe?: CriteriaType): KpiCriteria[] {
  return useKpiStore(
    useShallow((s) =>
      s.criteria
        .filter((c) => c.aktif && (tipe ? c.tipe === tipe : true))
        .sort((a, b) => a.urutan - b.urutan),
    ),
  );
}

export function createCriteria(input: Omit<KpiCriteria, 'id' | 'skorMaks'>): KpiCriteria {
  const criteria: KpiCriteria = { ...input, id: crypto.randomUUID(), skorMaks: 100 };
  useKpiStore.setState((s) => ({ criteria: [...s.criteria, criteria] }));
  void syncInsert('kpi_criteria', criteriaToRow(criteria));
  return criteria;
}

export function updateCriteria(
  id: string,
  patch: Partial<Omit<KpiCriteria, 'id' | 'skorMaks'>>,
): void {
  const before = useKpiStore.getState().criteria.find((c) => c.id === id);
  if (!before) return;
  const after: KpiCriteria = { ...before, ...patch };

  useKpiStore.setState((s) => ({
    criteria: s.criteria.map((c) => (c.id === id ? after : c)),
  }));
  void syncUpdate('kpi_criteria', id, criteriaToRow(after));
}

export function deleteCriteria(id: string): void {
  useKpiStore.setState((s) => ({ criteria: s.criteria.filter((c) => c.id !== id) }));
  void syncDelete('kpi_criteria', id);
}

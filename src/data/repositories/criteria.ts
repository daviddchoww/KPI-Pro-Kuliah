import { useShallow } from 'zustand/react/shallow';
import { logChange, logCreate, logDelete } from '@/lib/audit';
import { useKpiStore } from '@/data/store';
import type { CriteriaType, KpiCriteria } from '@/data/types';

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
  useKpiStore.setState((s) => ({
    criteria: [...s.criteria, criteria],
    auditLog: [...s.auditLog, logCreate('KpiCriteria', criteria.id, 'Kriteria dibuat')],
  }));
  return criteria;
}

export function updateCriteria(
  id: string,
  patch: Partial<Omit<KpiCriteria, 'id' | 'skorMaks'>>,
): void {
  const before = useKpiStore.getState().criteria.find((c) => c.id === id);
  if (!before) return;
  const after: KpiCriteria = { ...before, ...patch };
  const changes = logChange('KpiCriteria', id, before, after);

  useKpiStore.setState((s) => ({
    criteria: s.criteria.map((c) => (c.id === id ? after : c)),
    auditLog: [...s.auditLog, ...changes],
  }));
}

export function deleteCriteria(id: string): void {
  useKpiStore.setState((s) => ({
    criteria: s.criteria.filter((c) => c.id !== id),
    auditLog: [...s.auditLog, logDelete('KpiCriteria', id, 'Kriteria dihapus')],
  }));
}

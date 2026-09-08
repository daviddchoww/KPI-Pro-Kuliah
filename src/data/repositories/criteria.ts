import { useShallow } from 'zustand/react/shallow';
import { logChange, logCreate, logDelete, syncAuditLog } from '@/lib/audit';
import { syncDelete, syncInsert, syncUpdate } from '@/lib/supabaseSync';
import { useKpiStore } from '@/data/store';
import { criteriaToRow } from '@/data/supabaseMappers';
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
  const entry = logCreate('KpiCriteria', criteria.id, 'Kriteria dibuat');

  useKpiStore.setState((s) => ({
    criteria: [...s.criteria, criteria],
    auditLog: [...s.auditLog, entry],
  }));
  syncInsert('kpi_criteria', criteriaToRow(criteria));
  syncAuditLog([entry]);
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
  syncUpdate('kpi_criteria', id, criteriaToRow(after));
  syncAuditLog(changes);
}

export function deleteCriteria(id: string): void {
  const entry = logDelete('KpiCriteria', id, 'Kriteria dihapus');
  useKpiStore.setState((s) => ({
    criteria: s.criteria.filter((c) => c.id !== id),
    auditLog: [...s.auditLog, entry],
  }));
  syncDelete('kpi_criteria', id);
  syncAuditLog([entry]);
}

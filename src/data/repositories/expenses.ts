import { useShallow } from 'zustand/react/shallow';
import { logCreate } from '@/lib/audit';
import { useKpiStore } from '@/data/store';
import { recalculateBudgetTerpakai } from '@/data/repositories/projects';
import type { Expense } from '@/data/types';

export function useExpensesByProject(projectId: string | undefined): Expense[] {
  return useKpiStore(
    useShallow((s) =>
      projectId
        ? s.expenses
            .filter((e) => e.projectId === projectId)
            .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
        : [],
    ),
  );
}

export function createExpense(projectId: string, input: Omit<Expense, 'id' | 'projectId'>): Expense {
  const expense: Expense = { ...input, id: crypto.randomUUID(), projectId };
  useKpiStore.setState((s) => ({
    expenses: [...s.expenses, expense],
    auditLog: [...s.auditLog, logCreate('Expense', expense.id, 'Pengeluaran ditambahkan')],
  }));
  recalculateBudgetTerpakai(projectId);
  return expense;
}

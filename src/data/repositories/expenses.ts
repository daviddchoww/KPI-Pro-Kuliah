import { useShallow } from 'zustand/react/shallow';
import { logCreate, syncAuditLog } from '@/lib/audit';
import { syncInsert } from '@/lib/supabaseSync';
import { useKpiStore } from '@/data/store';
import { recalculateBudgetTerpakai } from '@/data/repositories/projects';
import { expenseToRow } from '@/data/supabaseMappers';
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
  const entry = logCreate('Expense', expense.id, 'Pengeluaran ditambahkan');

  useKpiStore.setState((s) => ({
    expenses: [...s.expenses, expense],
    auditLog: [...s.auditLog, entry],
  }));
  syncInsert('expenses', expenseToRow(expense));
  syncAuditLog([entry]);
  recalculateBudgetTerpakai(projectId);
  return expense;
}

import { logChange, logCreate, logDelete } from '@/lib/audit';
import { useKpiStore } from '@/data/store';
import type { Employee } from '@/data/types';

export function useEmployees(): Employee[] {
  return useKpiStore((s) => s.employees);
}

export function useEmployee(id: string | undefined): Employee | undefined {
  return useKpiStore((s) => (id ? s.employees.find((e) => e.id === id) : undefined));
}

export function isEmailTaken(email: string, excludeId?: string): boolean {
  const { employees } = useKpiStore.getState();
  return employees.some(
    (e) => e.id !== excludeId && e.email.toLowerCase() === email.toLowerCase(),
  );
}

export function createEmployee(input: Omit<Employee, 'id'>): Employee {
  const employee: Employee = { ...input, id: crypto.randomUUID() };
  useKpiStore.setState((s) => ({
    employees: [...s.employees, employee],
    auditLog: [...s.auditLog, logCreate('Employee', employee.id, 'Karyawan dibuat')],
  }));
  return employee;
}

export function updateEmployee(id: string, patch: Partial<Omit<Employee, 'id'>>): void {
  const before = useKpiStore.getState().employees.find((e) => e.id === id);
  if (!before) return;
  const after: Employee = { ...before, ...patch };
  const changes = logChange('Employee', id, before, after);

  useKpiStore.setState((s) => ({
    employees: s.employees.map((e) => (e.id === id ? after : e)),
    auditLog: [...s.auditLog, ...changes],
  }));
}

export type DeleteEmployeeResult = { ok: true } | { ok: false; reason: string };

export function deleteEmployee(id: string): DeleteEmployeeResult {
  const state = useKpiStore.getState();

  if (state.projects.some((p) => p.managerId === id)) {
    return { ok: false, reason: 'Karyawan masih menjadi manager pada sebuah project.' };
  }
  if (state.assessments.some((a) => a.employeeId === id)) {
    return { ok: false, reason: 'Karyawan sudah memiliki penilaian KPI.' };
  }

  useKpiStore.setState((s) => ({
    employees: s.employees.filter((e) => e.id !== id),
    auditLog: [...s.auditLog, logDelete('Employee', id, 'Karyawan dihapus')],
  }));
  return { ok: true };
}

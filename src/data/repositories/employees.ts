import { logChange, logCreate, logDelete, syncAuditLog } from '@/lib/audit'
import { syncDelete, syncInsert, syncUpdate } from '@/lib/supabaseSync'
import { useKpiStore } from '@/data/store'
import { employeeToRow } from '@/data/supabaseMappers'
import type { Employee } from '@/data/types'

export function useEmployees(): Employee[] {
  return useKpiStore((s) => s.employees)
}

export function useEmployee(id: string | undefined): Employee | undefined {
  return useKpiStore((s) => (id ? s.employees.find((e) => e.id === id) : undefined))
}

export function isEmailTaken(email: string, excludeId?: string): boolean {
  const { employees } = useKpiStore.getState()
  return employees.some(
    (e) => e.id !== excludeId && e.email.toLowerCase() === email.toLowerCase(),
  )
}

export function createEmployee(input: Omit<Employee, 'id'>): Employee {
  const employee: Employee = { ...input, id: crypto.randomUUID() }
  const entry = logCreate('Employee', employee.id, 'Karyawan dibuat')

  useKpiStore.setState((s) => ({
    employees: [...s.employees, employee],
    auditLog: [...s.auditLog, entry],
  }))
  syncInsert('employees', employeeToRow(employee))
  syncAuditLog([entry])
  return employee
}

export function updateEmployee(id: string, patch: Partial<Omit<Employee, 'id'>>): void {
  const before = useKpiStore.getState().employees.find((e) => e.id === id)
  if (!before) return
  const after: Employee = { ...before, ...patch }
  const changes = logChange('Employee', id, before, after)

  useKpiStore.setState((s) => ({
    employees: s.employees.map((e) => (e.id === id ? after : e)),
    auditLog: [...s.auditLog, ...changes],
  }))
  // auth_user_id sengaja tidak dikirim: kolom itu diisi trigger saat karyawan
  // sign up, dan salinan lokal bisa masih null kalau sign up-nya terjadi setelah
  // data dimuat — mengirimnya akan memutus tautan akun yang baru terbentuk.
  const { auth_user_id: _authUserId, ...row } = employeeToRow(after)
  syncUpdate('employees', id, row)
  syncAuditLog(changes)
}

export type DeleteEmployeeResult = { ok: true } | { ok: false; reason: string }

export function deleteEmployee(id: string): DeleteEmployeeResult {
  const state = useKpiStore.getState()

  if (state.projects.some((p) => p.managerId === id)) {
    return { ok: false, reason: 'Karyawan masih menjadi manager pada sebuah project.' }
  }
  if (state.assessments.some((a) => a.employeeId === id)) {
    return { ok: false, reason: 'Karyawan sudah memiliki penilaian KPI.' }
  }

  const entry = logDelete('Employee', id, 'Karyawan dihapus')
  useKpiStore.setState((s) => ({
    employees: s.employees.filter((e) => e.id !== id),
    auditLog: [...s.auditLog, entry],
  }))
  syncDelete('employees', id)
  syncAuditLog([entry])
  return { ok: true }
}

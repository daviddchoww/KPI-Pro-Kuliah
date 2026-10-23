import { useShallow } from 'zustand/react/shallow'
import { logChange, logCreate, logDelete, syncAuditLog } from '@/lib/audit'
import { syncDelete, syncInsert, syncUpdate } from '@/lib/supabaseSync'
import { useKpiStore } from '@/data/store'
import { employeeToRow, projectToRow } from '@/data/supabaseMappers'
import type { Employee, Project } from '@/data/types'

/**
 * Karyawan aktif saja. Akun 'pending' (hasil Sign Up yang belum disetujui)
 * sengaja tidak ikut supaya tidak muncul di dropdown penilaian, anggota tim,
 * PIC, maupun hitungan Dashboard — lihat usePendingEmployees.
 */
export function useEmployees(): Employee[] {
  return useKpiStore(useShallow((s) => s.employees.filter((e) => e.role !== 'pending')))
}

export function usePendingEmployees(): Employee[] {
  return useKpiStore(useShallow((s) => s.employees.filter((e) => e.role === 'pending')))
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

  // member_ids adalah array biasa (tanpa foreign key), jadi tidak ikut
  // dibersihkan database — dibuang manual dari setiap project yang memuatnya.
  const updatedProjects: Project[] = state.projects
    .filter((p) => p.memberIds.includes(id))
    .map((p) => ({ ...p, memberIds: p.memberIds.filter((m) => m !== id) }))

  const entry = logDelete('Employee', id, 'Karyawan dihapus')
  useKpiStore.setState((s) => ({
    employees: s.employees.filter((e) => e.id !== id),
    projects: s.projects.map((p) => updatedProjects.find((u) => u.id === p.id) ?? p),
    // Sisanya mengikuti aturan foreign key di database (contributions &
    // man_hours: ON DELETE CASCADE, pic_id: ON DELETE SET NULL).
    contributions: s.contributions.filter((c) => c.employeeId !== id),
    manHours: s.manHours.filter((m) => m.employeeId !== id),
    phases: s.phases.map((ph) => (ph.picId === id ? { ...ph, picId: null } : ph)),
    auditLog: [...s.auditLog, entry],
  }))
  syncDelete('employees', id)
  for (const project of updatedProjects) {
    syncUpdate('projects', project.id, { member_ids: projectToRow(project).member_ids })
  }
  syncAuditLog([entry])
  return { ok: true }
}

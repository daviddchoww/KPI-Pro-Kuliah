import { deleteAuthUser } from '@/lib/adminAuth'
import { syncDelete, syncInsert, syncUpdate } from '@/lib/supabaseSync'
import { useKpiStore } from '@/data/store'
import { employeeToRow, projectToRow } from '@/data/supabaseMappers'
import type { Employee, Project } from '@/data/types'

// Riwayat perubahan dicatat trigger database (migrations/0013), bukan di sini.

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
  useKpiStore.setState((s) => ({ employees: [...s.employees, employee] }))
  void syncInsert('employees', employeeToRow(employee))
  return employee
}

export function updateEmployee(id: string, patch: Partial<Omit<Employee, 'id'>>): void {
  const before = useKpiStore.getState().employees.find((e) => e.id === id)
  if (!before) return
  const after: Employee = { ...before, ...patch }

  useKpiStore.setState((s) => ({
    employees: s.employees.map((e) => (e.id === id ? after : e)),
  }))
  // auth_user_id sengaja tidak dikirim: kolom itu hanya diisi lewat
  // persetujuan pendaftaran (approve_signup), dan salinan lokal bisa basi —
  // mengirimnya bisa memutus tautan akun yang baru terbentuk.
  const { auth_user_id: _authUserId, ...row } = employeeToRow(after)
  void syncUpdate('employees', id, row)
}

export type DeleteEmployeeResult =
  | { ok: true; warning?: string }
  | { ok: false; reason: string }

export async function deleteEmployee(id: string): Promise<DeleteEmployeeResult> {
  const state = useKpiStore.getState()
  const employee = state.employees.find((e) => e.id === id)
  if (!employee) return { ok: false, reason: 'Karyawan tidak ditemukan.' }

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

  useKpiStore.setState((s) => ({
    employees: s.employees.filter((e) => e.id !== id),
    projects: s.projects.map((p) => updatedProjects.find((u) => u.id === p.id) ?? p),
    // Sisanya mengikuti aturan foreign key di database (contributions &
    // man_hours: ON DELETE CASCADE, pic_id: ON DELETE SET NULL).
    contributions: s.contributions.filter((c) => c.employeeId !== id),
    manHours: s.manHours.filter((m) => m.employeeId !== id),
    assignments: (s.assignments ?? []).filter((a) => a.employeeId !== id),
    phases: s.phases.map((ph) => (ph.picId === id ? { ...ph, picId: null } : ph)),
  }))
  for (const project of updatedProjects) {
    void syncUpdate('projects', project.id, { member_ids: projectToRow(project).member_ids })
  }

  const deleted = await syncDelete('employees', id)
  if (!deleted || !employee.authUserId) return { ok: true }

  // Akun login-nya ikut dihapus, supaya tidak tersisa akun tanpa karyawan.
  const result = await deleteAuthUser(employee.authUserId)
  return result.ok
    ? { ok: true }
    : { ok: true, warning: `Karyawan terhapus, tetapi akun login-nya gagal dihapus: ${result.message}` }
}

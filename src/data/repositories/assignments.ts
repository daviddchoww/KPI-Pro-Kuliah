import { useShallow } from 'zustand/react/shallow'
import { syncInsert, syncUpdate } from '@/lib/supabaseSync'
import { useKpiStore } from '@/data/store'
import { assignmentToRow, projectToRow } from '@/data/supabaseMappers'
import type { AlasanKeluar, ProjectAssignment } from '@/data/types'

// Penugasan karyawan per project (migrations/0017). Tabel project_assignments
// menyimpan riwayat masuk/keluar; projects.member_ids tetap = anggota aktif
// dan ikut diperbarui di sini supaya kartu lain (PIC tahapan, Man Hour) tetap
// memakai daftar anggota yang sama. Hanya Admin & HR/PM yang bisa menulis.

export function useAssignmentsByProject(projectId: string | undefined): ProjectAssignment[] {
  return useKpiStore(
    useShallow((s) =>
      projectId
        ? (s.assignments ?? [])
            .filter((a) => a.projectId === projectId)
            .sort((a, b) => b.tanggalMasuk.localeCompare(a.tanggalMasuk))
        : [],
    ),
  )
}

export function useAssignmentsByEmployee(employeeId: string | undefined): ProjectAssignment[] {
  return useKpiStore(
    useShallow((s) =>
      employeeId
        ? (s.assignments ?? [])
            .filter((a) => a.employeeId === employeeId)
            .sort((a, b) => b.tanggalMasuk.localeCompare(a.tanggalMasuk))
        : [],
    ),
  )
}

function activeAssignment(projectId: string, employeeId: string): ProjectAssignment | undefined {
  return (useKpiStore.getState().assignments ?? []).find(
    (a) => a.projectId === projectId && a.employeeId === employeeId && a.tanggalKeluar === null,
  )
}

function setMembers(projectId: string, update: (ids: string[]) => string[]): void {
  const project = useKpiStore.getState().projects.find((p) => p.id === projectId)
  if (!project) return
  const memberIds = update(project.memberIds)
  if (memberIds.length === project.memberIds.length && memberIds.every((id, i) => id === project.memberIds[i])) {
    return
  }
  const after = { ...project, memberIds }
  useKpiStore.setState((s) => ({ projects: s.projects.map((p) => (p.id === projectId ? after : p)) }))
  void syncUpdate('projects', projectId, projectToRow(after))
}

/** Masukkan karyawan ke project mulai `tanggalMasuk`. Tidak apa-apa kalau sudah aktif. */
export function assignEmployee(projectId: string, employeeId: string, tanggalMasuk: string): void {
  if (!activeAssignment(projectId, employeeId)) {
    const entry: ProjectAssignment = {
      id: crypto.randomUUID(),
      projectId,
      employeeId,
      tanggalMasuk,
      tanggalKeluar: null,
      alasanKeluar: null,
      pindahKeProjectId: null,
      createdAt: new Date().toISOString(),
    }
    useKpiStore.setState((s) => ({ assignments: [...(s.assignments ?? []), entry] }))
    void syncInsert('project_assignments', assignmentToRow(entry))
  }
  setMembers(projectId, (ids) => (ids.includes(employeeId) ? ids : [...ids, employeeId]))
}

export interface ReleaseInput {
  tanggalKeluar: string
  alasan: AlasanKeluar
  /** Wajib bila alasan = 'Pindah project'. */
  pindahKeProjectId?: string | null
  /** Tanggal mulai di project tujuan; bawaan = tanggalKeluar. */
  tanggalMasukBaru?: string
}

/** Keluarkan karyawan dari project; bila dipindah, sekaligus masukkan ke project tujuan. */
export function releaseEmployee(projectId: string, employeeId: string, input: ReleaseInput): void {
  const active = activeAssignment(projectId, employeeId)
  const pindahKe = input.alasan === 'Pindah project' ? (input.pindahKeProjectId ?? null) : null

  if (active) {
    // Tanggal keluar tidak boleh sebelum tanggal masuk (check constraint DB).
    const tanggalKeluar = input.tanggalKeluar < active.tanggalMasuk ? active.tanggalMasuk : input.tanggalKeluar
    const after: ProjectAssignment = {
      ...active,
      tanggalKeluar,
      alasanKeluar: input.alasan,
      pindahKeProjectId: pindahKe,
    }
    useKpiStore.setState((s) => ({
      assignments: (s.assignments ?? []).map((a) => (a.id === active.id ? after : a)),
    }))
    void syncUpdate('project_assignments', active.id, assignmentToRow(after))
  }
  setMembers(projectId, (ids) => ids.filter((id) => id !== employeeId))

  if (pindahKe) {
    assignEmployee(pindahKe, employeeId, input.tanggalMasukBaru ?? input.tanggalKeluar)
  }
}

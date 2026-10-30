import { syncDelete, syncInsert, syncUpdate } from '@/lib/supabaseSync'
import { useKpiStore } from '@/data/store'
import { projectToRow } from '@/data/supabaseMappers'
import type { Project } from '@/data/types'

// Riwayat perubahan dicatat trigger database (migrations/0013), bukan di sini.

export function useProjects(): Project[] {
  return useKpiStore((s) => s.projects)
}

export function useProject(id: string | undefined): Project | undefined {
  return useKpiStore((s) => (id ? s.projects.find((p) => p.id === id) : undefined))
}

/**
 * `afterSaved` dipanggil setelah percobaan insert ke Supabase selesai (sukses
 * atau masuk antrean), untuk menulis baris anak yang butuh FK ke project ini
 * — mis. penugasan anggota tim (repositories/assignments.ts).
 */
export function createProject(
  input: Omit<Project, 'id' | 'createdAt'>,
  afterSaved?: (project: Project) => void,
): Project {
  const project: Project = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  }
  useKpiStore.setState((s) => ({ projects: [...s.projects, project] }))
  void syncInsert('projects', projectToRow(project)).then(() => afterSaved?.(project))
  return project
}

export function updateProject(
  id: string,
  patch: Partial<Omit<Project, 'id' | 'createdAt'>>,
): void {
  const before = useKpiStore.getState().projects.find((p) => p.id === id)
  if (!before) return
  const after: Project = { ...before, ...patch }

  useKpiStore.setState((s) => ({
    projects: s.projects.map((p) => (p.id === id ? after : p)),
  }))
  void syncUpdate('projects', id, projectToRow(after))
}

export function deleteProject(id: string): void {
  useKpiStore.setState((s) => ({
    projects: s.projects.filter((p) => p.id !== id),
    phases: s.phases.filter((ph) => ph.projectId !== id),
    manHours: s.manHours.filter((m) => m.projectId !== id),
    contributions: s.contributions.filter((c) => c.projectId !== id),
    assignments: (s.assignments ?? [])
      .filter((a) => a.projectId !== id)
      .map((a) => (a.pindahKeProjectId === id ? { ...a, pindahKeProjectId: null } : a)),
    assessments: s.assessments.map((a) => (a.projectId === id ? { ...a, projectId: null } : a)),
  }))
  // Hapus baris project di Supabase; phases/man_hours/contributions ikut
  // terhapus lewat ON DELETE CASCADE, dan project_id di assessments
  // otomatis di-null-kan lewat ON DELETE SET NULL (lihat schema SQL).
  void syncDelete('projects', id)
}

import { logChange, logCreate, logDelete, syncAuditLog } from '@/lib/audit'
import { syncDelete, syncInsert, syncUpdate } from '@/lib/supabaseSync'
import { useKpiStore } from '@/data/store'
import { projectToRow } from '@/data/supabaseMappers'
import type { Project } from '@/data/types'

export function useProjects(): Project[] {
  return useKpiStore((s) => s.projects)
}

export function useProject(id: string | undefined): Project | undefined {
  return useKpiStore((s) => (id ? s.projects.find((p) => p.id === id) : undefined))
}

export function createProject(input: Omit<Project, 'id' | 'createdAt' | 'budgetTerpakai'>): Project {
  const project: Project = {
    ...input,
    id: crypto.randomUUID(),
    budgetTerpakai: 0,
    createdAt: new Date().toISOString(),
  }
  const entry = logCreate('Project', project.id, 'Project dibuat')

  useKpiStore.setState((s) => ({
    projects: [...s.projects, project],
    auditLog: [...s.auditLog, entry],
  }))
  syncInsert('projects', projectToRow(project))
  syncAuditLog([entry])
  return project
}

export function updateProject(
  id: string,
  patch: Partial<Omit<Project, 'id' | 'createdAt' | 'budgetTerpakai'>>,
): void {
  const before = useKpiStore.getState().projects.find((p) => p.id === id)
  if (!before) return
  const after: Project = { ...before, ...patch }
  const changes = logChange('Project', id, before, after)

  useKpiStore.setState((s) => ({
    projects: s.projects.map((p) => (p.id === id ? after : p)),
    auditLog: [...s.auditLog, ...changes],
  }))
  syncUpdate('projects', id, projectToRow(after))
  syncAuditLog(changes)
}

/**
 * Project.budgetTerpakai selalu dihitung ulang dari SUM(Expense.nominal)
 * untuk project tersebut (spec bagian 4 & 18 poin 3). Dipanggil oleh
 * repositories/expenses.ts setiap kali expense berubah.
 */
export function recalculateBudgetTerpakai(projectId: string): void {
  useKpiStore.setState((s) => {
    const total = s.expenses
      .filter((e) => e.projectId === projectId)
      .reduce((sum, e) => sum + e.nominal, 0)

    syncUpdate('projects', projectId, { budget_terpakai: total })

    return {
      projects: s.projects.map((p) => (p.id === projectId ? { ...p, budgetTerpakai: total } : p)),
    }
  })
}

export function deleteProject(id: string): void {
  const entry = logDelete('Project', id, 'Project dihapus')
  useKpiStore.setState((s) => ({
    projects: s.projects.filter((p) => p.id !== id),
    phases: s.phases.filter((ph) => ph.projectId !== id),
    expenses: s.expenses.filter((e) => e.projectId !== id),
    contributions: s.contributions.filter((c) => c.projectId !== id),
    assessments: s.assessments.map((a) => (a.projectId === id ? { ...a, projectId: null } : a)),
    auditLog: [...s.auditLog, entry],
  }))
  // Hapus baris project di Supabase; phases/expenses/contributions ikut
  // terhapus lewat ON DELETE CASCADE, dan project_id di assessments
  // otomatis di-null-kan lewat ON DELETE SET NULL (lihat schema SQL).
  syncDelete('projects', id)
  syncAuditLog([entry])
}

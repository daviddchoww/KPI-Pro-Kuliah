import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '@/components/common/Avatar'
import { DataCard } from '@/components/common/DataCard'
import { EmptyState } from '@/components/common/EmptyState'
import { ProgressBar } from '@/components/common/ProgressBar'
import { usePermissions } from '@/data/authStore'
import { useContributionsByProject, setContribution } from '@/data/repositories/contributions'
import { useEmployees } from '@/data/repositories/employees'
import type { Employee, Project } from '@/data/types'

interface TeamCardProps {
  project: Project
}

interface Member {
  employee: Employee
  persentase: number
}

export function TeamCard({ project }: TeamCardProps) {
  const contributions = useContributionsByProject(project.id)
  const employees = useEmployees()
  const { isEditor } = usePermissions()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftValue, setDraftValue] = useState(0)

  const members: Member[] = project.memberIds
    .map((id) => {
      const employee = employees.find((e) => e.id === id)
      if (!employee) return null
      const persentase = contributions.find((c) => c.employeeId === id)?.persentase ?? 0
      return { employee, persentase }
    })
    .filter((m): m is Member => m !== null)
    .sort((a, b) => b.persentase - a.persentase)

  function startEdit(employeeId: string, current: number) {
    setEditingId(employeeId)
    setDraftValue(current)
  }

  function saveEdit(employeeId: string) {
    // Database menolak nilai di luar 0-100 (check constraint), jadi dijepit di
    // sini supaya tampilan lokal & Supabase tidak berbeda.
    const persentase = Number.isFinite(draftValue) ? Math.min(100, Math.max(0, draftValue)) : 0
    setContribution(project.id, employeeId, persentase)
    setEditingId(null)
  }

  return (
    <DataCard title={`Tim & Kontribusi (${members.length})`}>
      {members.length === 0 ? (
        <EmptyState title="Belum ada anggota tim" />
      ) : (
        <div className="space-y-4">
          {members.map((m, index) => (
            <div key={m.employee.id} className="flex items-center gap-3">
              <span className="w-6 shrink-0 text-sm font-semibold text-muted-foreground">
                #{index + 1}
              </span>
              <Avatar name={m.employee.nama} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{m.employee.nama}</p>
                <p className="truncate text-xs text-muted-foreground">{m.employee.posisi}</p>
                {editingId !== m.employee.id && <ProgressBar value={m.persentase} className="mt-1.5" />}
              </div>
              {editingId === m.employee.id ? (
                <div className="flex shrink-0 items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={draftValue}
                    onChange={(e) => setDraftValue(Number(e.target.value))}
                    className="w-16 rounded-md border border-border bg-surface px-2 py-1 text-right text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => saveEdit(m.employee.id)}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Simpan
                  </button>
                </div>
              ) : (
                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-sm font-medium text-foreground">{m.persentase}%</span>
                  {isEditor && (
                    <button
                      type="button"
                      onClick={() => startEdit(m.employee.id, m.persentase)}
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                      aria-label={`Edit kontribusi ${m.employee.nama}`}
                    >
                      <Pencil className="size-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </DataCard>
  )
}

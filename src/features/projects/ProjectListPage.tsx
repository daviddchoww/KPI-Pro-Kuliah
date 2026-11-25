import { FolderKanban, Plus } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/common/EmptyState'
import { SearchInput } from '@/components/common/SearchInput'
import { PageHeader } from '@/components/layout/PageHeader'
import { PROJECT_STATUSES } from '@/constants/statuses'
import { usePermissions } from '@/data/authStore'
import { useProjects } from '@/data/repositories/projects'
import type { ProjectStatus } from '@/data/types'
import { ProjectCard } from '@/features/projects/ProjectCard'
import { metricsOrEmpty, useAllProjectMetrics, useRefreshPhaseScores } from '@/data/repositories/phases'
import { ProjectFormDialog } from '@/features/projects/ProjectFormDialog'
import { inlineInputClass } from '@/components/ui/field'
import { cn } from '@/lib/cn'

type StatusFilter = 'All' | ProjectStatus

export function ProjectListPage() {
  const projects = useProjects()
  const { isEditor } = usePermissions()
  const metrics = useAllProjectMetrics()
  useRefreshPhaseScores(isEditor)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')
  const [formOpen, setFormOpen] = useState(false)

  const query = search.trim().toLowerCase()
  const filtered = projects.filter((p) => {
    const matchesQuery =
      p.nama.toLowerCase().includes(query) || p.deskripsi.toLowerCase().includes(query)
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter
    return matchesQuery && matchesStatus
  })

  return (
    <>
      <PageHeader
        title="Projects"
        subtitle="Kelola semua project dan tahapannya"
        action={
          isEditor && (
            <button
              type="button"
              onClick={() => setFormOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="size-4" />
              Tambah Project
            </button>
          )
        }
      />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput value={search} onChange={setSearch} placeholder="Cari project..." className="max-w-md" />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          className={cn(inlineInputClass, 'w-auto min-w-36')}
        >
          <option value="All">All</option>
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={FolderKanban} title="Tidak ada project yang cocok." />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((project) => (
            <ProjectCard key={project.id} project={project} metrics={metricsOrEmpty(metrics, project.id)} />
          ))}
        </div>
      )}

      <ProjectFormDialog open={formOpen} onOpenChange={setFormOpen} project={null} />
    </>
  )
}

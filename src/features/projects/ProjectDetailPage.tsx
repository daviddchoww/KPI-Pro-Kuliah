import { ArrowLeft, CheckCircle, Star, Users, Zap } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AuditLogCard } from '@/components/common/AuditLogCard'
import { DataCard } from '@/components/common/DataCard'
import { EmptyState } from '@/components/common/EmptyState'
import { ProgressBar } from '@/components/common/ProgressBar'
import { StatCard } from '@/components/common/StatCard'
import { StatusBadge } from '@/components/common/StatusBadge'
import { useAuditLogByEntity } from '@/data/repositories/auditLog'
import { useProject } from '@/data/repositories/projects'
import { BudgetCard } from '@/features/projects/BudgetCard'
import { PhasesCard } from '@/features/projects/PhasesCard'
import { ProjectFormDialog } from '@/features/projects/ProjectFormDialog'
import { TeamCard } from '@/features/projects/TeamCard'
import { formatDate } from '@/lib/format'

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const project = useProject(id)
  const auditLog = useAuditLogByEntity('Project', id)
  const [editOpen, setEditOpen] = useState(false)

  if (!project) {
    return <EmptyState title="Project tidak ditemukan" />
  }

  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="mt-1 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Kembali"
          >
            <ArrowLeft className="size-5" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-foreground">{project.nama}</h1>
              <StatusBadge status={project.status} />
            </div>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{project.deskripsi}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setEditOpen(true)}
          className="shrink-0 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
        >
          Edit
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <StatCard label="Quality Score" value={project.qualityScore} icon={Star} />
          <ProgressBar value={project.qualityScore} className="mt-2" />
        </div>
        <div>
          <StatCard label="Team Performance" value={project.teamPerformance} icon={Users} />
          <ProgressBar value={project.teamPerformance} className="mt-2" />
        </div>
        <div>
          <StatCard label="Issue Handling" value={project.issueHandling} icon={Zap} />
          <ProgressBar value={project.issueHandling} className="mt-2" />
        </div>
        <div>
          <StatCard label="Completion Rate" value={`${project.completionRate}%`} icon={CheckCircle} />
          <ProgressBar value={project.completionRate} className="mt-2" />
        </div>
      </div>

      <div className="mt-6">
        <BudgetCard project={project} />
      </div>

      <div className="mt-6">
        <PhasesCard project={project} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DataCard title="Timeline">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Mulai</dt>
              <dd className="text-foreground">{formatDate(project.tanggalMulai)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Selesai</dt>
              <dd className="text-foreground">{formatDate(project.tanggalSelesai)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Deadline</dt>
              <dd className="font-medium text-deadline">{formatDate(project.deadline)}</dd>
            </div>
          </dl>
        </DataCard>

        <TeamCard project={project} />
      </div>

      <AuditLogCard auditLog={auditLog} className="mt-6" />

      <ProjectFormDialog open={editOpen} onOpenChange={setEditOpen} project={project} />
    </>
  )
}

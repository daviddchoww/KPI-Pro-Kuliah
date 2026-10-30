import { ArrowLeft, CheckCircle, Star, Trash2, Users, Zap } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AuditLogCard } from '@/components/common/AuditLogCard'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataCard } from '@/components/common/DataCard'
import { EmptyState } from '@/components/common/EmptyState'
import { OverdueBadge } from '@/components/common/OverdueBadge'
import { StatCard } from '@/components/common/StatCard'
import { StatusBadge } from '@/components/common/StatusBadge'
import { useAuditLogByEntity } from '@/data/repositories/auditLog'
import { deleteProject, useProject } from '@/data/repositories/projects'
import { usePermissions } from '@/data/authStore'
import { DailyReportsCard } from '@/features/projects/DailyReportsCard'
import { ManHourCard } from '@/features/projects/ManHourCard'
import { PhasesCard } from '@/features/projects/PhasesCard'
import { ProjectFormDialog } from '@/features/projects/ProjectFormDialog'
import { TeamCard } from '@/features/projects/TeamCard'
import { DEADLINE_TEXT_CLASS, getDeadlineState } from '@/lib/deadline'
import { formatDate } from '@/lib/format'

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const project = useProject(id)
  const auditLog = useAuditLogByEntity('Project', id)
  const { isEditor } = usePermissions()
  const [editOpen, setEditOpen] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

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
              <OverdueBadge project={project} />
            </div>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{project.deskripsi}</p>
          </div>
        </div>
        {isEditor && (
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="size-4" />
              Hapus
            </button>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              Edit
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Quality Score"
          value={project.qualityScore}
          icon={Star}
          progress={project.qualityScore}
        />
        <StatCard
          label="Team Performance"
          value={project.teamPerformance}
          icon={Users}
          progress={project.teamPerformance}
        />
        <StatCard
          label="Issue Handling"
          value={project.issueHandling}
          icon={Zap}
          progress={project.issueHandling}
        />
        <StatCard
          label="Completion Rate"
          value={`${project.completionRate}%`}
          icon={CheckCircle}
          progress={project.completionRate}
        />
      </div>

      <div className="mt-6">
        <ManHourCard project={project} />
      </div>

      <div className="mt-6">
        <PhasesCard project={project} />
      </div>

      <div className="mt-6">
        <DailyReportsCard project={project} />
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
              <dd className={DEADLINE_TEXT_CLASS[getDeadlineState(project.deadline, project.status)]}>
                {formatDate(project.deadline)}
              </dd>
            </div>
          </dl>
        </DataCard>

        <TeamCard project={project} />
      </div>

      <AuditLogCard auditLog={auditLog} className="mt-6" />

      <ProjectFormDialog open={editOpen} onOpenChange={setEditOpen} project={project} />

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title={`Hapus project "${project.nama}"?`}
        description="Tahapan, jam kerja, dan kontribusi tim di project ini ikut terhapus. Penilaian KPI yang terkait tetap ada, hanya tidak lagi tertaut ke project. Tindakan ini tidak dapat dibatalkan."
        onConfirm={() => {
          deleteProject(project.id)
          navigate('/projects', { replace: true })
        }}
      />
    </>
  )
}

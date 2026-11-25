import { ArrowLeft, CheckCircle, ClipboardCheck, Gauge, Layers, Trash2 } from 'lucide-react'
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
import { formatDate, formatScore } from '@/lib/format'
import { getRating } from '@/lib/scoring'
import { useProjectMetrics, useRefreshPhaseScores } from '@/data/repositories/phases'

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const project = useProject(id)
  const auditLog = useAuditLogByEntity('Project', id)
  const { isEditor } = usePermissions()
  const [editOpen, setEditOpen] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const metrics = useProjectMetrics(id)
  // Nilai tahapan dihitung database saat laporan dikonfirmasi: ambil yang terbaru.
  useRefreshPhaseScores(isEditor)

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
          label="Nilai Project (otomatis)"
          value={metrics.nilai === null ? '–' : formatScore(metrics.nilai)}
          subtitle={metrics.nilai === null ? 'Belum ada laporan bernilai' : getRating(metrics.nilai)}
          icon={Gauge}
          tone={metrics.nilai === null ? 'primary' : metrics.nilai >= 90 ? 'accent' : metrics.nilai >= 70 ? 'info' : 'danger'}
          progress={metrics.nilai ?? undefined}
        />
        <StatCard
          label="Completion Rate"
          value={`${metrics.completion}%`}
          subtitle="Otomatis dari progress tahapan"
          icon={CheckCircle}
          tone="success"
          progress={metrics.completion}
        />
        <StatCard
          label="Tahapan Dinilai"
          value={`${metrics.tahapanDinilai}/${metrics.totalTahapan}`}
          subtitle="Rata-rata biasa antar tahapan"
          icon={Layers}
          tone="violet"
        />
        <StatCard
          label="Laporan Dinilai"
          value={metrics.laporanDinilai}
          subtitle="Laporan harian terkonfirmasi"
          icon={ClipboardCheck}
          tone="info"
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

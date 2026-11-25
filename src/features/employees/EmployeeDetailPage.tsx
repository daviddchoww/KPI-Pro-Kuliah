import { ArrowLeft, Info, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Avatar } from '@/components/common/Avatar'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataCard } from '@/components/common/DataCard'
import { EmptyState } from '@/components/common/EmptyState'
import { ProgressBar } from '@/components/common/ProgressBar'
import { RatingBadge } from '@/components/common/RatingBadge'
import { RoleBadge } from '@/components/common/RoleBadge'
import { useCurrentEmployee, usePermissions } from '@/data/authStore'
import { useAssessmentsByEmployee, useEmployeeAverageScore } from '@/data/repositories/assessments'
import { deleteEmployee, useEmployee } from '@/data/repositories/employees'
import { useProjects } from '@/data/repositories/projects'
import { EmployeeFormDialog } from '@/features/employees/EmployeeFormDialog'
import { formatDate, formatScore } from '@/lib/format'
import { useAvatarUrl } from '@/lib/profile'
import { ScoreBadge } from '@/components/common/ScoreBadge'
import { metricsOrEmpty, useAllProjectMetrics } from '@/data/repositories/phases'

export function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const employee = useEmployee(id)
  const avgScore = useEmployeeAverageScore(id)
  const projectMetrics = useAllProjectMetrics()
  const assessments = useAssessmentsByEmployee(id)
  const projects = useProjects()
  const { isEditor, isAdmin } = usePermissions()
  const currentEmployee = useCurrentEmployee()
  const photoUrl = useAvatarUrl(employee?.fotoPath)
  const [editOpen, setEditOpen] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  if (!employee) {
    return (
      <EmptyState
        title="Karyawan tidak ditemukan"
        action={
          <Link to="/karyawan" className="text-sm font-medium text-primary hover:underline">
            Kembali ke daftar karyawan
          </Link>
        }
      />
    )
  }

  const followedProjects = projects.filter((p) => p.memberIds.includes(employee.id))
  const isSelf = employee.id === currentEmployee?.id
  // Admin tidak boleh menghapus barisnya sendiri: aksesnya langsung hilang.
  const canDelete = isAdmin && !isSelf
  // Baris Admin hanya boleh diubah Admin (dikunci juga di database, migrations/0012).
  const canEdit = isEditor && (isAdmin || employee.role !== 'admin')
  // Halaman ini khusus Admin/HR-PM (RequireEditor). Yang dinilai KPI hanya
  // role employee — Admin & HR/PM tidak punya penilaian (migrations/0016).
  const isAssessable = employee.role === 'employee'
  const canSeeKpi = isEditor && isAssessable

  async function handleDelete() {
    if (!employee) return
    setDeleting(true)
    const result = await deleteEmployee(employee.id)
    setDeleting(false)
    if (!result.ok) {
      setDeleteError(result.reason)
      return
    }
    navigate('/karyawan', { replace: true, state: result.warning ? { warning: result.warning } : undefined })
  }
  const sortedAssessments = [...assessments].sort((a, b) => b.createdAt.localeCompare(a.createdAt))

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
            <h1 className="text-2xl font-bold text-foreground">{employee.nama}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {employee.posisi} · {employee.departemen}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          {canDelete && (
            <button
              type="button"
              disabled={deleting}
              onClick={() => {
                setDeleteError(null)
                setConfirmDeleteOpen(true)
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="size-4" />
              {deleting ? 'Menghapus…' : 'Hapus'}
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              Edit
            </button>
          )}
        </div>
      </div>

      {deleteError && (
        <p className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          Tidak bisa dihapus: {deleteError}
        </p>
      )}

      <div
        className={
          canSeeKpi ? 'grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr_1fr]' : 'grid grid-cols-1 gap-4 lg:grid-cols-2'
        }
      >
        <DataCard>
          <div className="flex items-center gap-4">
            <Avatar name={employee.nama} src={photoUrl} size="lg" />
            <div className="min-w-0">
              <p className="truncate font-semibold text-foreground">{employee.nama}</p>
              {isEditor && employee.email && (
                <p className="truncate text-sm text-muted-foreground">{employee.email}</p>
              )}
              <div className="mt-1">
                <RoleBadge role={employee.role} />
              </div>
            </div>
          </div>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Bergabung</dt>
              <dd className="text-foreground">{formatDate(employee.tanggalBergabung)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Posisi</dt>
              <dd className="text-foreground">{employee.posisi || '-'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Departemen</dt>
              <dd className="text-foreground">{employee.departemen || '-'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Telepon</dt>
              <dd className="text-foreground">{employee.telepon || '-'}</dd>
            </div>
          </dl>
        </DataCard>

        {canSeeKpi && (
          <DataCard title="Rata-rata Skor KPI">
            <p className="text-4xl font-bold text-foreground">
              {avgScore === null ? '-' : formatScore(avgScore)}
            </p>
          </DataCard>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
          {canSeeKpi && (
            <DataCard title="Total Penilaian">
              <p className="text-3xl font-bold text-foreground">{assessments.length}</p>
            </DataCard>
          )}
          <DataCard title="Project Diikuti">
            <p className="text-3xl font-bold text-foreground">{followedProjects.length}</p>
          </DataCard>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DataCard
          title="Riwayat KPI"
          action={
            canSeeKpi && (
              <Link
                to={`/kpi/new?employeeId=${employee.id}`}
                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                <Plus className="size-4" />
                Buat Penilaian
              </Link>
            )
          }
        >
          {!canSeeKpi ? (
            <p className="flex items-start gap-2 text-sm text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0" />
              Admin dan HR/PM tidak dinilai KPI — penilaian hanya untuk role Karyawan.
            </p>
          ) : sortedAssessments.length === 0 ? (
            <EmptyState title="Belum ada penilaian KPI" />
          ) : (
            <div className="space-y-3">
              {sortedAssessments.map((a) => (
                <Link
                  key={a.id}
                  to={`/kpi/${a.id}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 hover:border-primary/40"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">Periode: {a.periode}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(a.createdAt)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-lg font-bold text-foreground">{formatScore(a.totalScore)}</span>
                    <RatingBadge rating={a.rating} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </DataCard>

        <DataCard title="Project yang Diikuti">
          {followedProjects.length === 0 ? (
            <EmptyState title="Belum mengikuti project" />
          ) : (
            <div className="space-y-4">
              {followedProjects.map((p) => (
                <Link key={p.id} to={`/projects/${p.id}`} className="block">
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-sm font-medium text-foreground">{p.nama}</p>
                    <span className="flex shrink-0 items-center gap-2 text-xs font-medium text-muted-foreground">
                      <ScoreBadge value={metricsOrEmpty(projectMetrics, p.id).nilai} emptyLabel="" />
                      {metricsOrEmpty(projectMetrics, p.id).completion}%
                    </span>
                  </div>
                  <ProgressBar value={metricsOrEmpty(projectMetrics, p.id).completion} className="mt-1.5" />
                </Link>
              ))}
            </div>
          )}
        </DataCard>
      </div>

      <EmployeeFormDialog open={editOpen} onOpenChange={setEditOpen} employee={employee} />

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title={`Hapus karyawan "${employee.nama}"?`}
        description={`Karyawan dikeluarkan dari semua project, beserta jam kerja & kontribusinya.${
          employee.authUserId ? ' Akun login-nya juga ikut dihapus.' : ''
        } Tindakan ini tidak dapat dibatalkan.`}
        onConfirm={() => void handleDelete()}
      />
    </>
  )
}

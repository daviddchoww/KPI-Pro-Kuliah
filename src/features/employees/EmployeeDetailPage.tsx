import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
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
import { formatDate } from '@/lib/format'

export function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const employee = useEmployee(id)
  const avgScore = useEmployeeAverageScore(id)
  const assessments = useAssessmentsByEmployee(id)
  const projects = useProjects()
  const { isEditor, isAdmin } = usePermissions()
  const currentEmployee = useCurrentEmployee()
  const [editOpen, setEditOpen] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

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
  // Admin tidak boleh menghapus barisnya sendiri: aksesnya langsung hilang.
  const canDelete = isAdmin && employee.id !== currentEmployee?.id

  function handleDelete() {
    if (!employee) return
    const result = deleteEmployee(employee.id)
    if (!result.ok) {
      setDeleteError(result.reason)
      return
    }
    navigate('/karyawan', { replace: true })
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
              onClick={() => {
                setDeleteError(null)
                setConfirmDeleteOpen(true)
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="size-4" />
              Hapus
            </button>
          )}
          {isEditor && (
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

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr_1fr]">
        <DataCard>
          <div className="flex items-center gap-4">
            <Avatar name={employee.nama} size="lg" />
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
          </dl>
        </DataCard>

        <DataCard title="Rata-rata Skor KPI">
          <p className="text-4xl font-bold text-foreground">
            {avgScore === null ? 0 : Math.round(avgScore)}
          </p>
        </DataCard>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <DataCard title="Total Penilaian">
            <p className="text-3xl font-bold text-foreground">{assessments.length}</p>
          </DataCard>
          <DataCard title="Project Diikuti">
            <p className="text-3xl font-bold text-foreground">{followedProjects.length}</p>
          </DataCard>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DataCard
          title="Riwayat KPI"
          action={
            isEditor && (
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
          {sortedAssessments.length === 0 ? (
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
                    <span className="text-lg font-bold text-foreground">
                      {Math.round(a.totalScore)}
                    </span>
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
                    <span className="text-xs font-medium text-muted-foreground">
                      {p.completionRate}%
                    </span>
                  </div>
                  <ProgressBar value={p.completionRate} className="mt-1.5" />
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
        description="Karyawan dikeluarkan dari semua project, beserta jam kerja & kontribusinya. Kalau punya akun login, akun itu tidak bisa lagi melihat data. Tindakan ini tidak dapat dibatalkan."
        onConfirm={handleDelete}
      />
    </>
  )
}

import { zodResolver } from '@hookform/resolvers/zod'
import { AlertTriangle, Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataCard } from '@/components/common/DataCard'
import { ProgressBar } from '@/components/common/ProgressBar'
import { PHASE_STATUSES } from '@/constants/statuses'
import { usePermissions } from '@/data/authStore'
import { useEmployees } from '@/data/repositories/employees'
import { createPhase, deletePhase, updatePhase, usePhasesByProject } from '@/data/repositories/phases'
import type { PhaseStatus, Project, ProjectPhase } from '@/data/types'
import { formatDate } from '@/lib/format'
import { computePhaseProgress } from '@/lib/scoring'

const PHASE_STATUS_STYLES: Record<PhaseStatus, string> = {
  'Not Started': 'bg-muted text-muted-foreground',
  'In Progress': 'bg-status-planning/10 text-status-planning',
  Done: 'bg-status-ongoing/10 text-status-ongoing',
}

const phaseSchema = z.object({
  nama: z.string().trim().min(1, 'Nama wajib diisi'),
  status: z.enum(['Not Started', 'In Progress', 'Done']),
  bobot: z.number({ error: 'Bobot wajib diisi' }).min(0, 'Bobot 0-100').max(100, 'Bobot 0-100'),
  progress: z
    .number({ error: 'Progress wajib diisi' })
    .min(0, 'Progress 0-100')
    .max(100, 'Progress 0-100'),
  deadline: z.string(),
  picId: z.string(),
})

type PhaseFormValues = z.infer<typeof phaseSchema>

function emptyValues(): PhaseFormValues {
  return { nama: '', status: 'Not Started', bobot: 25, progress: 0, deadline: '', picId: '' }
}

interface PhasesCardProps {
  project: Project
}

export function PhasesCard({ project }: PhasesCardProps) {
  const phases = usePhasesByProject(project.id)
  const employees = useEmployees()
  const { isEditor } = usePermissions()
  const [editingPhase, setEditingPhase] = useState<ProjectPhase | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ProjectPhase | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<PhaseFormValues>({
    resolver: zodResolver(phaseSchema),
    defaultValues: emptyValues(),
  })

  useEffect(() => {
    if (!formOpen) return
    reset(
      editingPhase
        ? {
            nama: editingPhase.nama,
            status: editingPhase.status,
            bobot: editingPhase.bobot,
            progress: editingPhase.progress,
            deadline: editingPhase.deadline ?? '',
            picId: editingPhase.picId ?? '',
          }
        : emptyValues(),
    )
  }, [formOpen, editingPhase, reset])

  const watchedStatus = watch('status')
  const watchedProgress = watch('progress')
  // PIC hanya dari anggota tim project ini (plus PIC lama kalau ia sudah
  // bukan anggota, supaya data yang ada tidak hilang dari dropdown).
  const picOptions = employees.filter(
    (e) => project.memberIds.includes(e.id) || e.id === editingPhase?.picId,
  )

  const totalBobot = phases.reduce((sum, p) => sum + p.bobot, 0)
  const weightedProgress = computePhaseProgress(phases)

  function openAdd() {
    setEditingPhase(null)
    setFormOpen(true)
  }

  function openEdit(phase: ProjectPhase) {
    setEditingPhase(phase)
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditingPhase(null)
  }

  function onSubmit(values: PhaseFormValues) {
    const payload = {
      nama: values.nama,
      status: values.status,
      bobot: values.bobot,
      // "Done" berarti selesai 100% (dikunci juga di database, migrations/0014).
      progress: values.status === 'Done' ? 100 : values.progress,
      deadline: values.deadline || null,
      picId: values.picId || null,
    }
    if (editingPhase) {
      updatePhase(editingPhase.id, payload)
    } else {
      createPhase(project.id, payload)
    }
    closeForm()
  }

  return (
    <DataCard
      title="Tahapan Project"
      action={
        isEditor && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted"
          >
            <Plus className="size-4" />
            Tambah Tahapan
          </button>
        )
      }
    >
      <p className="mb-4 text-sm text-muted-foreground">
        Progress Tahapan: <span className="font-medium text-foreground">{Math.round(weightedProgress)}%</span>
        {totalBobot !== 100 && phases.length > 0 && (
          <span className="ml-2 inline-flex items-center gap-1 text-xs text-status-revision">
            <AlertTriangle className="size-3.5" />
            Total bobot {totalBobot}% (tidak harus 100%)
          </span>
        )}
      </p>

      {formOpen && (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mb-4 space-y-3 rounded-lg border border-border p-4"
        >
          <div>
            <label htmlFor="phase-nama" className="text-sm font-medium text-foreground">
              Nama
            </label>
            <input
              id="phase-nama"
              {...register('nama')}
              placeholder="Front End"
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {errors.nama && <p className="mt-1 text-xs text-destructive">{errors.nama.message}</p>}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="phase-status" className="text-sm font-medium text-foreground">
                Status
              </label>
              <select
                id="phase-status"
                {...register('status', {
                  onChange: (e) => {
                    if (e.target.value === 'Done') setValue('progress', 100)
                  },
                })}
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {PHASE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="phase-pic" className="text-sm font-medium text-foreground">
                PIC
              </label>
              <select
                id="phase-pic"
                {...register('picId')}
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Pilih PIC</option>
                {picOptions.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nama}
                  </option>
                ))}
              </select>
              {picOptions.length === 0 && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Belum ada anggota tim. Tambahkan lewat Edit project.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="phase-bobot" className="text-sm font-medium text-foreground">
                Bobot (%)
              </label>
              <input
                id="phase-bobot"
                type="number"
                min={0}
                max={100}
                {...register('bobot', { valueAsNumber: true })}
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {errors.bobot && <p className="mt-1 text-xs text-destructive">{errors.bobot.message}</p>}
            </div>
            <div>
              <label htmlFor="phase-progress" className="text-sm font-medium text-foreground">
                Progress (%)
              </label>
              <input
                id="phase-progress"
                type="number"
                min={0}
                max={100}
                {...register('progress', { valueAsNumber: true })}
                // readOnly, bukan disabled: input disabled dikirim react-hook-form sebagai undefined.
                readOnly={watchedStatus === 'Done'}
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground read-only:bg-muted read-only:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {watchedStatus === 'Done' && (
                <p className="mt-1 text-xs text-muted-foreground">Status Done = 100%.</p>
              )}
              {watchedStatus !== 'Done' && watchedProgress === 100 && (
                <button
                  type="button"
                  onClick={() => setValue('status', 'Done', { shouldDirty: true })}
                  className="mt-1 text-left text-xs font-medium text-primary hover:underline"
                >
                  Progress 100% — jadikan status Done?
                </button>
              )}
              {errors.progress && (
                <p className="mt-1 text-xs text-destructive">{errors.progress.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="phase-deadline" className="text-sm font-medium text-foreground">
                Deadline
              </label>
              <input
                id="phase-deadline"
                type="date"
                {...register('deadline')}
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={closeForm}
              className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Simpan
            </button>
          </div>
        </form>
      )}

      {phases.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada tahapan.</p>
      ) : (
        <div className="space-y-3">
          {phases.map((phase) => {
            const pic = employees.find((e) => e.id === phase.picId)
            return (
              <div key={phase.id} className="rounded-lg border border-border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-foreground">{phase.nama}</p>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${PHASE_STATUS_STYLES[phase.status]}`}
                      >
                        {phase.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Bobot: {phase.bobot}% · PIC: {pic?.nama ?? '-'} · Deadline: {formatDate(phase.deadline)}
                    </p>
                  </div>
                  {isEditor && (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(phase)}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                        aria-label={`Edit tahapan ${phase.nama}`}
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(phase)}
                        className="rounded-md p-1.5 text-destructive hover:bg-destructive/10"
                        aria-label={`Hapus tahapan ${phase.nama}`}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <ProgressBar value={phase.progress} className="flex-1" />
                  <span className="shrink-0 text-sm font-medium text-foreground">{phase.progress}%</span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                  <span>Quality: {project.qualityScore}</span>
                  <span>Team: {project.teamPerformance}</span>
                  <span>Issue: {project.issueHandling}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title={`Hapus tahapan "${deleteTarget?.nama ?? ''}"?`}
        description="Tindakan ini tidak dapat dibatalkan."
        onConfirm={() => {
          if (deleteTarget) deletePhase(deleteTarget.id)
        }}
      />
    </DataCard>
  )
}

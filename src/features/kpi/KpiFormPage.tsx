import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { RatingBadge } from '@/components/common/RatingBadge'
import { ScoreSlider } from '@/components/common/ScoreSlider'
import { PageHeader } from '@/components/layout/PageHeader'
import { useCurrentEmployee, usePermissions } from '@/data/authStore'
import {
  createAssessment,
  isPeriodeTaken,
  updateAssessment,
  useAssessment,
} from '@/data/repositories/assessments'
import { useCriteria } from '@/data/repositories/criteria'
import { useEmployees } from '@/data/repositories/employees'
import { useProjects } from '@/data/repositories/projects'
import type { CriteriaType, KpiCriteria } from '@/data/types'
import { formatScore } from '@/lib/format'
import { computeTotalScore, getRating } from '@/lib/scoring'

const scoreSchema = z.object({
  criteriaId: z.string(),
  nilai: z.number().min(0).max(100),
  catatan: z.string(),
})

const assessmentSchema = z.object({
  employeeId: z.string().min(1, 'Pilih karyawan yang dinilai'),
  periode: z.string().trim().min(1, 'Periode wajib diisi'),
  projectId: z.string(),
  scores: z.array(scoreSchema),
  strength: z.string(),
  weakness: z.string(),
  recommendation: z.string(),
})

type AssessmentFormValues = z.infer<typeof assessmentSchema>

interface ScoreMeta {
  criteriaId: string
  nama: string
  deskripsi: string
  tipe: CriteriaType
  aktif: boolean
}

function buildFieldMeta(criteriaId: string, allCriteria: KpiCriteria[]): ScoreMeta {
  const c = allCriteria.find((cr) => cr.id === criteriaId)
  return {
    criteriaId,
    nama: c?.nama ?? 'Kriteria tidak ditemukan',
    deskripsi: c?.deskripsi ?? '',
    tipe: c?.tipe ?? 'hardskill',
    aktif: c?.aktif ?? false,
  }
}

export function KpiFormPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { isEditor } = usePermissions()
  const currentEmployee = useCurrentEmployee()
  const editId = searchParams.get('editId')
  const prefillEmployeeId = searchParams.get('employeeId')

  const existingAssessment = useAssessment(editId ?? undefined)
  const isEdit = editId !== null && existingAssessment !== undefined

  const employees = useEmployees()
  // Penilai = akun yang sedang login, tidak bisa dipilih (dikunci juga oleh
  // trigger database, migrations/0011). Saat edit, penilai aslinya tetap.
  const penilai = isEdit
    ? employees.find((e) => e.id === existingAssessment.penilaiId)
    : currentEmployee
  const projects = useProjects()
  const allCriteria = useCriteria()
  const activeCriteria = allCriteria.filter((c) => c.aktif)

  const scoreMeta: ScoreMeta[] = isEdit
    ? existingAssessment.scores.map((s) => buildFieldMeta(s.criteriaId, allCriteria))
    : activeCriteria.map((c) => buildFieldMeta(c.id, allCriteria))

  const initialScores = isEdit
    ? existingAssessment.scores.map((s) => ({ criteriaId: s.criteriaId, nilai: s.nilai, catatan: s.catatan }))
    : activeCriteria.map((c) => ({ criteriaId: c.id, nilai: 0, catatan: '' }))

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<AssessmentFormValues>({
    resolver: zodResolver(assessmentSchema),
    defaultValues: {
      employeeId: existingAssessment?.employeeId ?? prefillEmployeeId ?? '',
      periode: existingAssessment?.periode ?? '',
      projectId: existingAssessment?.projectId ?? '',
      scores: initialScores,
      strength: existingAssessment?.strength ?? '',
      weakness: existingAssessment?.weakness ?? '',
      recommendation: existingAssessment?.recommendation ?? '',
    },
  })

  const watchedScores = watch('scores')
  const liveTotal = computeTotalScore(watchedScores)
  const liveRating = getRating(liveTotal)

  const hardskillMeta = scoreMeta.filter((m) => m.tipe === 'hardskill')
  const softskillMeta = scoreMeta.filter((m) => m.tipe === 'softskill')

  function onSubmit(values: AssessmentFormValues) {
    if (isPeriodeTaken(values.employeeId, values.periode, existingAssessment?.id)) {
      setError('periode', { message: 'Karyawan ini sudah punya penilaian untuk periode tersebut' })
      return
    }

    const payload = {
      employeeId: values.employeeId,
      periode: values.periode,
      projectId: values.projectId || null,
      scores: values.scores,
      strength: values.strength,
      weakness: values.weakness,
      recommendation: values.recommendation,
    }

    if (isEdit) {
      updateAssessment(existingAssessment.id, payload)
      navigate(`/kpi/${existingAssessment.id}`)
    } else {
      const created = createAssessment({ ...payload, penilaiId: currentEmployee?.id ?? '' })
      navigate(`/kpi/${created.id}`)
    }
  }

  function renderScoreField(meta: ScoreMeta, index: number) {
    return (
      <div key={meta.criteriaId} className="rounded-lg border border-border p-4">
        <input type="hidden" {...register(`scores.${index}.criteriaId`)} />
        <div className="flex items-center gap-2">
          <p className="font-medium text-foreground">{meta.nama}</p>
          {!meta.aktif && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              nonaktif
            </span>
          )}
        </div>
        {meta.deskripsi && <p className="mt-1 text-sm text-muted-foreground">{meta.deskripsi}</p>}
        <div className="mt-3">
          <ScoreSlider
            value={watchedScores[index]?.nilai ?? 0}
            onChange={(nilai) => setValue(`scores.${index}.nilai`, nilai)}
          />
        </div>
        <textarea
          {...register(`scores.${index}.catatan`)}
          rows={2}
          placeholder="Catatan..."
          className="mt-3 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
    )
  }

  // Karyawan (view-only) tidak boleh membuat/mengubah penilaian sama sekali,
  // termasuk lewat akses URL langsung — bukan cuma tombolnya yang disembunyikan.
  if (!isEditor) {
    return <Navigate to="/kpi" replace />
  }

  return (
    <>
      <PageHeader
        title={isEdit ? 'Edit Penilaian KPI' : 'Buat Penilaian KPI'}
        subtitle="Penilaian performa karyawan"
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="rounded-xl border border-border bg-surface p-5">
          <h3 className="mb-4 text-base font-semibold text-foreground">Identitas Penilaian</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="kpi-employee" className="text-sm font-medium text-foreground">
                Karyawan yang Dinilai
              </label>
              <select
                id="kpi-employee"
                {...register('employeeId')}
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Pilih Karyawan</option>
                {/* Admin & HR/PM tidak dinilai KPI (ditolak juga oleh trigger, migrations/0016). */}
                {employees
                  .filter((e) => e.role === 'employee' || e.id === existingAssessment?.employeeId)
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nama}
                    </option>
                  ))}
              </select>
              {errors.employeeId && (
                <p className="mt-1 text-xs text-destructive">{errors.employeeId.message}</p>
              )}
            </div>

            <div>
              <p className="text-sm font-medium text-foreground">Penilai</p>
              <div className="mt-1 w-full rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
                {penilai?.nama ?? '-'}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {isEdit ? 'Penilai asli tidak berubah saat diedit.' : 'Otomatis: akun yang sedang login.'}
              </p>
            </div>

            <div>
              <label htmlFor="kpi-periode" className="text-sm font-medium text-foreground">
                Periode Penilaian
              </label>
              <input
                id="kpi-periode"
                {...register('periode')}
                placeholder="Q1 2025, Mei 2025"
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {errors.periode && (
                <p className="mt-1 text-xs text-destructive">{errors.periode.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="kpi-project" className="text-sm font-medium text-foreground">
                Project Terkait (Opsional)
              </label>
              <select
                id="kpi-project"
                {...register('projectId')}
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Pilih Project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Skor</p>
              <p className="text-4xl font-bold text-foreground">{formatScore(liveTotal)}</p>
            </div>
            <RatingBadge rating={liveRating} />
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <h3 className="mb-4 text-base font-semibold text-foreground">Penilaian Hardskill</h3>
          <div className="space-y-4">
            {hardskillMeta.map((meta) =>
              renderScoreField(
                meta,
                scoreMeta.findIndex((m) => m.criteriaId === meta.criteriaId),
              ),
            )}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <h3 className="mb-4 text-base font-semibold text-foreground">Penilaian Softskill</h3>
          <div className="space-y-4">
            {softskillMeta.map((meta) =>
              renderScoreField(
                meta,
                scoreMeta.findIndex((m) => m.criteriaId === meta.criteriaId),
              ),
            )}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <h3 className="mb-4 text-base font-semibold text-foreground">Komentar Evaluasi</h3>
          <div className="space-y-4">
            <div>
              <label htmlFor="kpi-strength" className="text-sm font-medium text-foreground">
                Strength (Kelebihan)
              </label>
              <textarea
                id="kpi-strength"
                {...register('strength')}
                rows={2}
                placeholder="Apa kelebihan karyawan ini?"
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label htmlFor="kpi-weakness" className="text-sm font-medium text-foreground">
                Weakness (Kelemahan)
              </label>
              <textarea
                id="kpi-weakness"
                {...register('weakness')}
                rows={2}
                placeholder="Apa kelemahan yang perlu diperbaiki?"
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label htmlFor="kpi-recommendation" className="text-sm font-medium text-foreground">
                Recommendation (Rekomendasi)
              </label>
              <textarea
                id="kpi-recommendation"
                {...register('recommendation')}
                rows={2}
                placeholder="Rekomendasi untuk pengembangan karyawan"
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Link
            to="/kpi"
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
          >
            Batal
          </Link>
          <button
            type="submit"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Simpan Penilaian
          </button>
        </div>
      </form>
    </>
  )
}

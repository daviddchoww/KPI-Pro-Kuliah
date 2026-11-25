import { ArrowLeft, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AuditLogCard } from '@/components/common/AuditLogCard'
import { Avatar } from '@/components/common/Avatar'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataCard } from '@/components/common/DataCard'
import { EmptyState } from '@/components/common/EmptyState'
import { ProgressBar } from '@/components/common/ProgressBar'
import { RatingBadge } from '@/components/common/RatingBadge'
import { usePermissions } from '@/data/authStore'
import { deleteAssessment, useAssessment } from '@/data/repositories/assessments'
import { useAuditLogByEntity } from '@/data/repositories/auditLog'
import { useCriteria } from '@/data/repositories/criteria'
import { useEmployee } from '@/data/repositories/employees'
import type { CriteriaScore } from '@/data/types'
import { formatScore } from '@/lib/format'
import { buttonVariants } from '@/components/ui/button-variants'

export function KpiDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const assessment = useAssessment(id)
  const employee = useEmployee(assessment?.employeeId)
  const penilai = useEmployee(assessment?.penilaiId)
  const allCriteria = useCriteria()
  const auditLog = useAuditLogByEntity('KpiAssessment', id)
  const { isEditor, isAdmin } = usePermissions()
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

  if (!assessment) {
    return (
      <EmptyState
        title="Penilaian tidak ditemukan"
        action={
          <Link to="/kpi" className="text-sm font-medium text-primary hover:underline">
            Kembali ke daftar KPI
          </Link>
        }
      />
    )
  }

  function criteriaMeta(score: CriteriaScore) {
    const c = allCriteria.find((cr) => cr.id === score.criteriaId)
    return {
      nama: c?.nama ?? 'Kriteria tidak ditemukan',
      aktif: c?.aktif ?? false,
      tipe: c?.tipe ?? 'hardskill',
    }
  }

  const hardskillScores = assessment.scores.filter((s) => criteriaMeta(s).tipe === 'hardskill')
  const softskillScores = assessment.scores.filter((s) => criteriaMeta(s).tipe === 'softskill')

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
            <h1 className="text-2xl font-bold text-foreground">Detail Penilaian KPI</h1>
            <p className="mt-1 text-sm text-muted-foreground">Periode: {assessment.periode}</p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="size-4" />
              Hapus
            </button>
          )}
          {isEditor && (
            <Link
              to={`/kpi/new?editId=${assessment.id}`}
              className={buttonVariants({ variant: 'outline' })}
            >
              Edit
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DataCard>
          <div className="flex items-center gap-4">
            <Avatar name={employee?.nama ?? '?'} size="lg" />
            <div className="min-w-0">
              <p className="truncate font-semibold text-foreground">
                {employee?.nama ?? 'Karyawan tidak ditemukan'}
              </p>
              <p className="truncate text-sm text-muted-foreground">
                {employee?.posisi} · {employee?.departemen}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Dinilai oleh: {penilai?.nama ?? '-'}
              </p>
            </div>
          </div>
        </DataCard>

        <DataCard>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Skor Akhir</p>
              <p className="text-4xl font-bold text-foreground">
                {formatScore(assessment.totalScore)}
                <span className="text-base font-normal text-muted-foreground">/100</span>
              </p>
            </div>
            <RatingBadge rating={assessment.rating} />
          </div>
          <dl className="mt-4 space-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
            <div className="flex justify-between">
              <dt>90 - 100</dt>
              <dd>Top Performer</dd>
            </div>
            <div className="flex justify-between">
              <dt>70 - 89</dt>
              <dd>Average</dd>
            </div>
            <div className="flex justify-between">
              <dt>&lt; 70</dt>
              <dd>Need Improvement</dd>
            </div>
          </dl>
        </DataCard>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DataCard title="Hardskill">
          <div className="space-y-4">
            {hardskillScores.map((s) => {
              const meta = criteriaMeta(s)
              return (
                <div key={s.criteriaId}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground">{meta.nama}</p>
                      {!meta.aktif && (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                          nonaktif
                        </span>
                      )}
                    </div>
                    <span className="text-sm font-semibold text-foreground">{s.nilai}</span>
                  </div>
                  <ProgressBar value={s.nilai} className="mt-1.5" />
                  {s.catatan && <p className="mt-1 text-xs text-muted-foreground">{s.catatan}</p>}
                </div>
              )
            })}
          </div>
        </DataCard>

        <DataCard title="Softskill">
          <div className="space-y-4">
            {softskillScores.map((s) => {
              const meta = criteriaMeta(s)
              return (
                <div key={s.criteriaId}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground">{meta.nama}</p>
                      {!meta.aktif && (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                          nonaktif
                        </span>
                      )}
                    </div>
                    <span className="text-sm font-semibold text-foreground">{s.nilai}</span>
                  </div>
                  <ProgressBar value={s.nilai} className="mt-1.5" />
                  {s.catatan && <p className="mt-1 text-xs text-muted-foreground">{s.catatan}</p>}
                </div>
              )
            })}
          </div>
        </DataCard>
      </div>

      {assessment.strength && (
        <DataCard title="Strength (Kelebihan)" className="mt-6">
          <p className="text-sm text-foreground">{assessment.strength}</p>
        </DataCard>
      )}
      {assessment.weakness && (
        <DataCard title="Weakness (Kelemahan)" className="mt-6">
          <p className="text-sm text-foreground">{assessment.weakness}</p>
        </DataCard>
      )}
      {assessment.recommendation && (
        <DataCard title="Recommendation (Rekomendasi)" className="mt-6">
          <p className="text-sm text-foreground">{assessment.recommendation}</p>
        </DataCard>
      )}

      <AuditLogCard auditLog={auditLog} className="mt-6" />

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title={`Hapus penilaian ${employee?.nama ?? ''} periode ${assessment.periode}?`}
        description="Penilaian dihapus permanen dan tercatat di riwayat perubahan. Tindakan ini tidak dapat dibatalkan."
        onConfirm={() => {
          deleteAssessment(assessment.id)
          navigate('/kpi', { replace: true })
        }}
      />
    </>
  )
}

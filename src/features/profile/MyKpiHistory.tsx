import { BarChart3, ChevronDown } from 'lucide-react'
import { DataCard } from '@/components/common/DataCard'
import { EmptyState } from '@/components/common/EmptyState'
import { ProgressBar } from '@/components/common/ProgressBar'
import { RatingBadge } from '@/components/common/RatingBadge'
import { useAssessmentsByEmployee } from '@/data/repositories/assessments'
import type { CriteriaScore, CriteriaType } from '@/data/types'
import { useMyKpiLookup, type CriteriaInfo } from '@/features/profile/useMyKpiLookup'
import { formatDate, formatScore } from '@/lib/format'

const UNKNOWN_CRITERIA: CriteriaInfo = { nama: 'Kriteria', tipe: 'hardskill', aktif: true, urutan: 999 }

const GROUP_TITLES: Record<CriteriaType, string> = {
  hardskill: 'Hardskill',
  softskill: 'Softskill',
}

function ScoreGroup({
  title,
  scores,
  info,
}: {
  title: string
  scores: CriteriaScore[]
  info: (score: CriteriaScore) => CriteriaInfo
}) {
  if (scores.length === 0) return null
  return (
    <div>
      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h4>
      <div className="space-y-3">
        {scores.map((s) => (
          <div key={s.criteriaId}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-foreground">{info(s).nama}</p>
              <span className="text-sm font-semibold text-foreground">{s.nilai}</span>
            </div>
            <ProgressBar value={s.nilai} className="mt-1" />
            {s.catatan && <p className="mt-1 text-xs text-muted-foreground">{s.catatan}</p>}
          </div>
        ))}
      </div>
    </div>
  )
}

interface MyKpiHistoryProps {
  employeeId: string
  className?: string
}

/** "Riwayat KPI Saya" di halaman Profil — khusus role Karyawan. */
export function MyKpiHistory({ employeeId, className }: MyKpiHistoryProps) {
  const assessments = useAssessmentsByEmployee(employeeId)
  const { criteriaById, assessorById } = useMyKpiLookup(assessments.length > 0)
  const sorted = [...assessments].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const info = (score: CriteriaScore) => criteriaById.get(score.criteriaId) ?? UNKNOWN_CRITERIA

  return (
    <DataCard title="Riwayat KPI Saya" className={className}>
      {sorted.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="Belum ada penilaian KPI."
          description="Penilaian dari Admin atau HR/PM akan muncul di sini."
        />
      ) : (
        <div className="space-y-3">
          {sorted.map((a, index) => {
            const ordered = [...a.scores].sort((x, y) => info(x).urutan - info(y).urutan)
            const penilai = assessorById.get(a.penilaiId)
            return (
              <details
                key={a.id}
                open={index === 0}
                className="group rounded-lg border border-border open:border-primary/40"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">Periode {a.periode}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(a.createdAt)}
                      {penilai && ` · Dinilai oleh ${penilai}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xl font-bold text-foreground">{formatScore(a.totalScore)}</span>
                    <RatingBadge rating={a.rating} />
                    <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
                  </div>
                </summary>

                <div className="space-y-5 border-t border-border p-4">
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    {(['hardskill', 'softskill'] as const).map((tipe) => (
                      <ScoreGroup
                        key={tipe}
                        title={GROUP_TITLES[tipe]}
                        scores={ordered.filter((s) => info(s).tipe === tipe)}
                        info={info}
                      />
                    ))}
                  </div>

                  {(
                    [
                      ['Strength (Kelebihan)', a.strength],
                      ['Weakness (Kelemahan)', a.weakness],
                      ['Recommendation (Rekomendasi)', a.recommendation],
                    ] as const
                  ).map(
                    ([label, text]) =>
                      text && (
                        <div key={label}>
                          <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            {label}
                          </h4>
                          <p className="mt-1 whitespace-pre-line text-sm text-foreground">{text}</p>
                        </div>
                      ),
                  )}
                </div>
              </details>
            )
          })}
        </div>
      )}
    </DataCard>
  )
}

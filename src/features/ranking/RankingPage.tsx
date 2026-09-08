import { AlertTriangle, TrendingUp, Trophy, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/common/Avatar'
import { EmptyState } from '@/components/common/EmptyState'
import { RatingBadge } from '@/components/common/RatingBadge'
import { PageHeader } from '@/components/layout/PageHeader'
import { useAssessments } from '@/data/repositories/assessments'
import { useEmployees } from '@/data/repositories/employees'
import type { KpiAssessment, Rating } from '@/data/types'
import { cn } from '@/lib/cn'
import { getRating } from '@/lib/scoring'

interface RankingRow {
  assessment: KpiAssessment
  employeeName: string
  employeePosisi: string
  rating: Rating
}

const GROUPS: { rating: Rating; heading: string }[] = [
  { rating: 'Top Performer', heading: 'Top Performer (skor 90-100)' },
  { rating: 'Average', heading: 'Average (skor 70-89)' },
  { rating: 'Need Improvement', heading: 'Need Improvement (skor <70)' },
]

const SUMMARY_STYLES: Record<Rating, string> = {
  'Top Performer': 'bg-rating-top/10 text-rating-top',
  Average: 'bg-rating-average/10 text-rating-average',
  'Need Improvement': 'bg-rating-need/10 text-rating-need',
}

const SUMMARY_ICONS: Record<Rating, typeof Trophy> = {
  'Top Performer': Trophy,
  Average: TrendingUp,
  'Need Improvement': AlertTriangle,
}

const MEDAL_STYLES = ['bg-amber-400 text-white', 'bg-slate-300 text-slate-700', 'bg-amber-700 text-white']

function RankBadge({ rank }: { rank: number }) {
  return (
    <div
      className={cn(
        'flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold',
        MEDAL_STYLES[rank - 1] ?? 'bg-muted text-muted-foreground',
      )}
    >
      {rank}
    </div>
  )
}

export function RankingPage() {
  const assessments = useAssessments()
  const employees = useEmployees()
  const [periode, setPeriode] = useState('All')

  const periodeOptions = [...new Set(assessments.map((a) => a.periode))]

  // Setiap baris ranking merepresentasikan satu penilaian (bukan rata-rata karyawan),
  // karena filter & tampilan periode bersifat per-penilaian (spec bagian 14).
  const rows: RankingRow[] = assessments
    .filter((a) => periode === 'All' || a.periode === periode)
    .flatMap((assessment) => {
      const employee = employees.find((e) => e.id === assessment.employeeId)
      if (!employee) return []
      return [
        {
          assessment,
          employeeName: employee.nama,
          employeePosisi: employee.posisi,
          rating: getRating(assessment.totalScore),
        },
      ]
    })

  const groups = GROUPS.map((group) => ({
    ...group,
    rows: rows
      .filter((r) => r.rating === group.rating)
      .sort((a, b) => b.assessment.totalScore - a.assessment.totalScore),
  }))

  return (
    <>
      <PageHeader
        title="Ranking Karyawan"
        subtitle="Peringkat performa karyawan berdasarkan KPI"
        action={
          <select
            value={periode}
            onChange={(e) => setPeriode(e.target.value)}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="All">All</option>
            {periodeOptions.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {groups.map((group) => {
          const Icon = SUMMARY_ICONS[group.rating]
          return (
            <div key={group.rating} className={cn('rounded-xl border border-border p-5', SUMMARY_STYLES[group.rating])}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">{group.rating}</p>
                <Icon className="size-5" />
              </div>
              <p className="mt-2 text-3xl font-bold">{group.rows.length}</p>
            </div>
          )
        })}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={Users}
          title="Belum ada penilaian untuk ditampilkan."
        />
      ) : (
        <div className="mt-6 flex flex-col gap-6">
          {groups.map(
            (group) =>
              group.rows.length > 0 && (
                <div key={group.rating}>
                  <h3 className="mb-3 text-sm font-semibold text-foreground">{group.heading}</h3>
                  <div className="flex flex-col gap-3">
                    {group.rows.map((row, index) => (
                      <Link
                        key={row.assessment.id}
                        to={`/kpi/${row.assessment.id}`}
                        className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4 transition hover:border-primary/40 hover:shadow-sm"
                      >
                        <RankBadge rank={index + 1} />
                        <Avatar name={row.employeeName} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-foreground">{row.employeeName}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {row.employeePosisi} · {row.assessment.periode}
                          </p>
                        </div>
                        <span className="shrink-0 text-2xl font-bold text-foreground">
                          {Math.round(row.assessment.totalScore)}
                        </span>
                        <RatingBadge rating={row.rating} />
                      </Link>
                    ))}
                  </div>
                </div>
              ),
          )}
        </div>
      )}
    </>
  )
}

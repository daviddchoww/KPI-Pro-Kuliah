import { AlertTriangle, Crown, TrendingUp, Trophy, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/common/Avatar'
import { EmptyState } from '@/components/common/EmptyState'
import { RatingBadge } from '@/components/common/RatingBadge'
import { PageHeader } from '@/components/layout/PageHeader'
import { cardClass } from '@/components/ui/card'
import { inlineInputClass } from '@/components/ui/field'
import { useAssessments } from '@/data/repositories/assessments'
import { useEmployees } from '@/data/repositories/employees'
import type { Rating } from '@/data/types'
import { cn } from '@/lib/cn'
import { formatScore } from '@/lib/format'
import { getRating } from '@/lib/scoring'

/** Satu penilaian di ranking. */
interface RankingEntry {
  assessmentId: string
  employeeId: string
  periode: string
  rating: Rating
  totalScore: number
}

interface RankingRow extends RankingEntry {
  employeeName: string
  employeePosisi: string
}

const GROUPS: { rating: Rating; heading: string }[] = [
  { rating: 'Top Performer', heading: 'Top Performer (skor 90-100)' },
  { rating: 'Average', heading: 'Average (skor 70-89)' },
  { rating: 'Need Improvement', heading: 'Need Improvement (skor <70)' },
]

const SUMMARY_STYLES: Record<Rating, string> = {
  'Top Performer': 'bg-rating-top/12 text-rating-top ring-rating-top/20',
  Average: 'bg-rating-average/12 text-rating-average ring-rating-average/20',
  'Need Improvement': 'bg-rating-need/12 text-rating-need ring-rating-need/20',
}

const SUMMARY_ICONS: Record<Rating, typeof Trophy> = {
  'Top Performer': Trophy,
  Average: TrendingUp,
  'Need Improvement': AlertTriangle,
}

// Teks medali memakai navy sidebar supaya kontras di atas emas/perak/perunggu.
const MEDAL_STYLES = ['bg-medal-gold text-sidebar', 'bg-medal-silver text-sidebar', 'bg-medal-bronze text-sidebar']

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
  // Halaman khusus Admin & HR/PM (RequireEditor). Admin & HR/PM sendiri tidak
  // dinilai KPI (migrations/0016), jadi ranking hanya memuat role employee.
  const employees = useEmployees().filter((e) => e.role === 'employee')
  const [periode, setPeriode] = useState('All')

  const entries: RankingEntry[] = assessments.map((a) => ({
    assessmentId: a.id,
    employeeId: a.employeeId,
    periode: a.periode,
    rating: getRating(a.totalScore),
    totalScore: a.totalScore,
  }))

  const periodeOptions = [...new Set(entries.map((e) => e.periode))]

  // Setiap baris ranking merepresentasikan satu penilaian (bukan rata-rata karyawan),
  // karena filter & tampilan periode bersifat per-penilaian (spec bagian 14).
  const rows: RankingRow[] = entries
    .filter((e) => periode === 'All' || e.periode === periode)
    .flatMap((entry) => {
      const employee = employees.find((e) => e.id === entry.employeeId)
      if (!employee) return []
      return [{ ...entry, employeeName: employee.nama, employeePosisi: employee.posisi }]
    })

  const groups = GROUPS.map((group) => {
    const groupRows = rows.filter((r) => r.rating === group.rating)
    return {
      ...group,
      rows: groupRows.sort((a, b) => b.totalScore - a.totalScore),
    }
  })

  return (
    <>
      <PageHeader
        title="Ranking Karyawan"
        subtitle="Peringkat performa karyawan berdasarkan KPI"
        action={
          <select
            value={periode}
            onChange={(e) => setPeriode(e.target.value)}
            aria-label="Filter periode"
            className={cn(inlineInputClass, 'w-auto min-w-36')}
          >
            <option value="All">Semua periode</option>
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
            <div key={group.rating} className={cn(cardClass, 'flex items-center gap-4 p-5')}>
              <span className={cn('flex size-12 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset', SUMMARY_STYLES[group.rating])}>
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[13px] font-medium text-muted-foreground">{group.rating}</p>
                <p className="tabular text-3xl font-extrabold tracking-tight text-foreground">{group.rows.length}</p>
              </div>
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
        <div className="mt-6 flex flex-col gap-8">
          <Podium rows={[...rows].sort((a, b) => b.totalScore - a.totalScore).slice(0, 3)} />
          {groups.map(
            (group) =>
              group.rows.length > 0 && (
                <div key={group.rating}>
                  <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.06em] text-muted-foreground">{group.heading}</h2>
                  <div className="flex flex-col gap-3">
                    {group.rows.map((row, index) => (
                      <Link
                        key={row.assessmentId}
                        to={`/kpi/${row.assessmentId}`}
                        className={cn(cardClass, 'flex items-center gap-3 p-4 transition-[box-shadow,border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-raised sm:gap-4')}
                      >
                        <RankBadge rank={index + 1} />
                        <Avatar name={row.employeeName} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-foreground">{row.employeeName}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {row.employeePosisi} · {row.periode}
                          </p>
                        </div>
                        <span className="tabular shrink-0 text-2xl font-extrabold tracking-tight text-foreground">
                          {formatScore(row.totalScore)}
                        </span>
                        <RatingBadge rating={row.rating} className="hidden sm:inline-flex" />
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

const PODIUM_ORDER = [1, 0, 2] // perak – emas – perunggu
const PODIUM_HEIGHT = ['h-28', 'h-20', 'h-14']

/** Tiga skor tertinggi (lintas kategori) sebagai podium. */
function Podium({ rows }: { rows: RankingRow[] }) {
  if (rows.length === 0) return null
  return (
    <section aria-label="Tiga skor tertinggi" className={cn(cardClass, 'relative overflow-hidden px-4 pb-0 pt-6 sm:px-8')}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(600px_220px_at_50%_0%,color-mix(in_oklab,var(--medal-gold)_14%,transparent),transparent_70%)]"
      />
      <h2 className="relative text-center text-sm font-bold uppercase tracking-[0.08em] text-muted-foreground">
        Podium Skor Tertinggi
      </h2>
      <ol className="relative mx-auto mt-6 grid max-w-2xl grid-cols-3 items-end gap-3 sm:gap-6">
        {PODIUM_ORDER.map((rankIndex) => {
          const row = rows[rankIndex]
          if (!row) return <li key={rankIndex} aria-hidden="true" />
          const first = rankIndex === 0
          return (
            <li key={row.assessmentId} className="flex flex-col items-center text-center">
              <Link to={`/kpi/${row.assessmentId}`} className="group flex flex-col items-center rounded-xl p-1">
                {first && <Crown className="mb-1 size-6 text-medal-gold" aria-hidden="true" />}
                <div className="relative">
                  <Avatar
                    name={row.employeeName}
                    size={first ? 'lg' : 'md'}
                    className={cn('ring-4 transition-transform group-hover:scale-105', first ? 'ring-medal-gold/60' : rankIndex === 1 ? 'ring-medal-silver/60' : 'ring-medal-bronze/60')}
                  />
                </div>
                <p className="mt-2 line-clamp-1 max-w-[9rem] text-sm font-bold text-foreground">{row.employeeName}</p>
                <p className="line-clamp-1 max-w-[9rem] text-xs text-muted-foreground">{row.periode}</p>
                <p className="tabular mt-1 text-xl font-extrabold tracking-tight text-foreground">{formatScore(row.totalScore)}</p>
              </Link>
              <div
                className={cn(
                  'mt-3 flex w-full items-start justify-center rounded-t-xl pt-2 text-2xl font-extrabold',
                  PODIUM_HEIGHT[rankIndex],
                  MEDAL_STYLES[rankIndex],
                )}
              >
                <span className="sr-only">Peringkat </span>
                {rankIndex + 1}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

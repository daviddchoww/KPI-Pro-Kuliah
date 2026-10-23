import { AlertTriangle, Lock, TrendingUp, Trophy, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/common/Avatar'
import { EmptyState } from '@/components/common/EmptyState'
import { RatingBadge } from '@/components/common/RatingBadge'
import { PageHeader } from '@/components/layout/PageHeader'
import { useCurrentEmployee, usePermissions } from '@/data/authStore'
import { useAssessments } from '@/data/repositories/assessments'
import { useEmployees } from '@/data/repositories/employees'
import type { Rating } from '@/data/types'
import { cn } from '@/lib/cn'
import { formatScore } from '@/lib/format'
import { getRating } from '@/lib/scoring'
import { supabase } from '@/lib/supabaseClient'

/** Satu penilaian di ranking. `totalScore` null = skor disembunyikan (Karyawan). */
interface RankingEntry {
  assessmentId: string
  employeeId: string
  periode: string
  rating: Rating
  totalScore: number | null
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

/**
 * Karyawan tidak bisa membaca penilaian orang lain (RLS, migrations/0011),
 * jadi ranking mereka diambil dari RPC get_kpi_ranking: urutan, kategori &
 * periode semua orang, tanpa skor dan tanpa komentar evaluasi.
 */
function usePublicRanking(enabled: boolean): { entries: RankingEntry[]; loading: boolean } {
  const [entries, setEntries] = useState<RankingEntry[]>([])
  const [loading, setLoading] = useState(enabled)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    void supabase.rpc('get_kpi_ranking').then(({ data, error }) => {
      if (cancelled) return
      if (error) console.error('[supabase] Gagal memuat ranking:', error.message)
      setEntries(
        ((data ?? []) as {
          assessment_id: string
          employee_id: string
          periode: string
          rating: Rating
          total_score: number | string | null
        }[]).map((r) => ({
          assessmentId: r.assessment_id,
          employeeId: r.employee_id,
          periode: r.periode,
          rating: r.rating,
          totalScore: r.total_score === null ? null : Number(r.total_score),
        })),
      )
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [enabled])

  return { entries, loading }
}

export function RankingPage() {
  const assessments = useAssessments()
  const employees = useEmployees()
  const { isEditor } = usePermissions()
  const currentEmployee = useCurrentEmployee()
  const publicRanking = usePublicRanking(!isEditor)
  const [periode, setPeriode] = useState('All')

  const entries: RankingEntry[] = isEditor
    ? assessments.map((a) => ({
        assessmentId: a.id,
        employeeId: a.employeeId,
        periode: a.periode,
        rating: getRating(a.totalScore),
        totalScore: a.totalScore,
      }))
    : publicRanking.entries

  const periodeOptions = [...new Set(entries.map((e) => e.periode))]

  // Setiap baris ranking merepresentasikan satu penilaian (bukan rata-rata karyawan),
  // karena filter & tampilan periode bersifat per-penilaian (spec bagian 14).
  // Urutan asli dipertahankan: untuk Karyawan, RPC sudah mengurutkan dari skor tertinggi.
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
      rows: isEditor
        ? groupRows.sort((a, b) => (b.totalScore ?? 0) - (a.totalScore ?? 0))
        : groupRows,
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

      {!isEditor && (
        <p className="mb-4 flex items-start gap-2 rounded-lg border border-border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
          <Lock className="mt-0.5 size-4 shrink-0" />
          Skor dan komentar evaluasi karyawan lain bersifat rahasia. Anda hanya bisa membuka detail
          penilaian milik Anda sendiri.
        </p>
      )}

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

      {publicRanking.loading && !isEditor ? (
        <p className="mt-6 text-sm text-muted-foreground">Memuat ranking…</p>
      ) : rows.length === 0 ? (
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
                    {group.rows.map((row, index) => {
                      const canOpen = isEditor || row.employeeId === currentEmployee?.id
                      const content = (
                        <>
                          <RankBadge rank={index + 1} />
                          <Avatar name={row.employeeName} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold text-foreground">{row.employeeName}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {row.employeePosisi} · {row.periode}
                            </p>
                          </div>
                          {row.totalScore !== null && (
                            <span className="shrink-0 text-2xl font-bold text-foreground">
                              {formatScore(row.totalScore)}
                            </span>
                          )}
                          <RatingBadge rating={row.rating} />
                        </>
                      )
                      return canOpen ? (
                        <Link
                          key={row.assessmentId}
                          to={`/kpi/${row.assessmentId}`}
                          className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4 transition hover:border-primary/40 hover:shadow-sm"
                        >
                          {content}
                        </Link>
                      ) : (
                        <div
                          key={row.assessmentId}
                          className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4"
                        >
                          {content}
                        </div>
                      )
                    })}
                  </div>
                </div>
              ),
          )}
        </div>
      )}
    </>
  )
}

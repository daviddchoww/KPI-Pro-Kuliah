import { ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, ClipboardList, Minus, TrendingUp, Trophy } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Link } from 'react-router-dom'
import {
  chartAxisTick,
  chartGridStroke,
  chartTooltipItemStyle,
  chartTooltipLabelStyle,
  chartTooltipStyle,
  greeting,
} from '@/components/common/chartTheme'
import { DataCard } from '@/components/common/DataCard'
import { EmptyState } from '@/components/common/EmptyState'
import { RatingBadge } from '@/components/common/RatingBadge'
import { StatCard } from '@/components/common/StatCard'
import { PageHeader } from '@/components/layout/PageHeader'
import { useCurrentEmployee } from '@/data/authStore'
import { useAssessmentsByEmployee } from '@/data/repositories/assessments'
import type { Rating } from '@/data/types'
import { cn } from '@/lib/cn'
import { formatScore } from '@/lib/format'
import { averageScore, getRating } from '@/lib/scoring'
import { useReducedMotion } from '@/lib/useReducedMotion'

const RATING_COLORS: Record<Rating, string> = {
  'Top Performer': 'var(--rating-top)',
  Average: 'var(--rating-average)',
  'Need Improvement': 'var(--rating-need)',
}

/**
 * Dashboard untuk role Karyawan: hanya ringkasan KPI pribadi. Statistik
 * project & perusahaan tidak ditampilkan (datanya pun ditolak RLS, 0016).
 */
export function EmployeeDashboard() {
  const reduceMotion = useReducedMotion()
  const currentEmployee = useCurrentEmployee()
  const assessments = useAssessmentsByEmployee(currentEmployee?.id)

  // Urut kronologis (lama -> baru) untuk grafik riwayat per periode/quarter.
  const history = [...assessments].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const latest = history.at(-1)
  const previous = history.at(-2)
  const avg = averageScore(history.map((a) => a.totalScore))
  const delta = latest && previous ? latest.totalScore - previous.totalScore : null

  const chartData = history.map((a) => ({
    periode: a.periode,
    skor: Math.round(a.totalScore * 10) / 10,
    rating: a.rating,
  }))

  const DeltaIcon = delta === null || delta === 0 ? Minus : delta > 0 ? ArrowUpRight : ArrowDownRight
  const firstName = currentEmployee?.nama.split(' ')[0] ?? ''

  return (
    <>
      <PageHeader title={`${greeting()}, ${firstName}`} subtitle="Ringkasan KPI pribadi Anda." />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Hero skor terbaru */}
        <section
          aria-label="Skor KPI terbaru"
          className="relative overflow-hidden rounded-2xl bg-sidebar p-6 text-sidebar-foreground shadow-raised sm:p-8 lg:col-span-7"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(520px_300px_at_100%_0%,rgb(45_212_191_/_0.22),transparent_70%)]"
          />
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full text-sidebar-active opacity-10"
            viewBox="0 0 400 80"
            preserveAspectRatio="none"
          >
            <path d="M0 40 Q50 20 100 40 T200 40 T300 40 T400 40 V80 H0Z" fill="currentColor" />
          </svg>
          <div className="relative">
            <p className="text-sm font-medium text-sidebar-muted">
              Skor KPI terbaru{latest ? ` · ${latest.periode}` : ''}
            </p>
            <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-2">
              <p className="tabular text-6xl font-extrabold leading-none tracking-tight sm:text-7xl">
                {latest ? formatScore(latest.totalScore) : '—'}
              </p>
              {latest && <span className="pb-2 text-lg font-semibold text-sidebar-muted">/ 100</span>}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {latest ? (
                <RatingBadge rating={latest.rating} className="bg-white/[0.08] ring-white/15" />
              ) : (
                <span className="text-sm text-sidebar-muted">Belum pernah dinilai.</span>
              )}
              {delta !== null && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
                    delta > 0 && 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/25',
                    delta < 0 && 'bg-red-400/10 text-red-300 ring-red-400/25',
                    delta === 0 && 'bg-white/[0.06] text-sidebar-muted ring-white/15',
                  )}
                >
                  <DeltaIcon className="size-3.5" aria-hidden="true" />
                  {delta > 0 ? 'Naik' : delta < 0 ? 'Turun' : 'Tetap'} {formatScore(Math.abs(delta))} poin dari{' '}
                  {previous?.periode}
                </span>
              )}
            </div>
            {latest && (
              <div className="mt-6 h-2 w-full overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sidebar-active/70 to-sidebar-active"
                  style={{ width: `${Math.min(100, latest.totalScore)}%` }}
                />
              </div>
            )}
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          <StatCard
            label="Rata-rata Skor"
            value={history.length > 0 ? formatScore(avg) : '—'}
            subtitle={
              history.length > 0 ? `${history.length} penilaian · ${getRating(avg)}` : 'Belum ada penilaian'
            }
            icon={ClipboardList}
            tone="violet"
          />
          <StatCard
            label="Perubahan Skor"
            value={delta === null ? '—' : `${delta >= 0 ? '+' : ''}${formatScore(delta)}`}
            subtitle={previous ? `Dibanding ${previous.periode}` : 'Butuh minimal 2 penilaian'}
            icon={TrendingUp}
            tone={delta !== null && delta < 0 ? 'danger' : 'success'}
          />
        </div>
      </div>

      <DataCard
        className="mt-4"
        title="Riwayat Skor per Quarter"
        description="90+ Top Performer · 70–89 Average · <70 Need Improvement"
        action={
          <Link
            to="/profil"
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-primary transition-colors hover:bg-primary/10"
          >
            Rincian penilaian
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        }
      >
        {chartData.length === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="Belum ada penilaian KPI."
            description="Skor Anda akan muncul di sini setelah dinilai oleh Admin atau HR/PM."
          />
        ) : (
          <div role="img" aria-label={chartData.map((d) => `${d.periode}: ${formatScore(d.skor)}`).join(', ')}>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData} margin={{ top: 24, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={chartGridStroke} strokeDasharray="4 4" />
                <XAxis dataKey="periode" tick={chartAxisTick} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={chartAxisTick} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'var(--muted)', opacity: 0.6 }}
                  contentStyle={chartTooltipStyle}
                  labelStyle={chartTooltipLabelStyle}
                  itemStyle={chartTooltipItemStyle}
                  formatter={(value) => [formatScore(Number(value)), 'Skor']}
                />
                <Bar dataKey="skor" radius={[8, 8, 0, 0]} maxBarSize={56} isAnimationActive={!reduceMotion}>
                  <LabelList
                    dataKey="skor"
                    position="top"
                    formatter={(value) => formatScore(Number(value))}
                    className="fill-foreground text-xs font-bold"
                  />
                  {chartData.map((entry, index) => (
                    <Cell key={index} fill={RATING_COLORS[entry.rating]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </DataCard>

      {latest && (
        <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
          <Trophy className="size-3.5" aria-hidden="true" />
          Kategori dihitung dari skor penilaian terbaru.
        </p>
      )}
    </>
  )
}

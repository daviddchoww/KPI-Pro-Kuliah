import { BarChart3, ClipboardList, TrendingUp, Trophy } from 'lucide-react'
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Link } from 'react-router-dom'
import { DataCard } from '@/components/common/DataCard'
import { EmptyState } from '@/components/common/EmptyState'
import { RatingBadge } from '@/components/common/RatingBadge'
import { StatCard } from '@/components/common/StatCard'
import { PageHeader } from '@/components/layout/PageHeader'
import { useCurrentEmployee } from '@/data/authStore'
import { useAssessmentsByEmployee } from '@/data/repositories/assessments'
import type { Rating } from '@/data/types'
import { formatScore } from '@/lib/format'
import { averageScore, getRating } from '@/lib/scoring'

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

  return (
    <>
      <PageHeader
        title={`Halo, ${currentEmployee?.nama ?? ''}`}
        subtitle="Ringkasan KPI pribadi Anda"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Skor KPI Terbaru"
          value={latest ? formatScore(latest.totalScore) : '-'}
          subtitle={latest ? `Periode ${latest.periode}` : 'Belum pernah dinilai'}
          icon={BarChart3}
          iconClassName="bg-emerald-500/10 text-emerald-600"
          progress={latest?.totalScore}
        />
        <StatCard
          label="Kategori"
          value={latest ? <RatingBadge rating={latest.rating} /> : '-'}
          subtitle="90+ Top Performer · 70-89 Average · <70 Need Improvement"
          icon={Trophy}
          iconClassName="bg-amber-500/10 text-amber-600"
        />
        <StatCard
          label="Perubahan Skor"
          value={delta === null ? '-' : `${delta >= 0 ? '+' : ''}${formatScore(delta)}`}
          subtitle={previous ? `Dibanding ${previous.periode}` : 'Butuh minimal 2 penilaian'}
          icon={TrendingUp}
          iconClassName="bg-blue-500/10 text-blue-600"
        />
        <StatCard
          label="Rata-rata Skor"
          value={history.length > 0 ? formatScore(avg) : '-'}
          subtitle={
            history.length > 0
              ? `${history.length} penilaian · ${getRating(avg)}`
              : 'Belum ada penilaian'
          }
          icon={ClipboardList}
          iconClassName="bg-purple-500/10 text-purple-600"
        />
      </div>

      <DataCard
        className="mt-4"
        title="Riwayat Skor per Quarter"
        action={
          <Link to="/profil" className="text-sm font-medium text-primary hover:underline">
            Rincian penilaian →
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
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData} margin={{ top: 24 }}>
              <XAxis dataKey="periode" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: 'var(--muted)' }}
                formatter={(value) => [formatScore(Number(value)), 'Skor']}
              />
              <Bar dataKey="skor" radius={[6, 6, 0, 0]} maxBarSize={56}>
                <LabelList
                  dataKey="skor"
                  position="top"
                  formatter={(value) => formatScore(Number(value))}
                  className="fill-foreground text-xs"
                />
                {chartData.map((entry, index) => (
                  <Cell key={index} fill={RATING_COLORS[entry.rating]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </DataCard>
    </>
  )
}

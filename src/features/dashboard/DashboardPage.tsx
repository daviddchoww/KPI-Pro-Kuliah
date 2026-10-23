import { isSameMonth, parseISO } from 'date-fns'
import { BarChart3, FolderKanban, Trophy, Users } from 'lucide-react'
import { Bar, BarChart, Cell, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { Link } from 'react-router-dom'
import { DataCard } from '@/components/common/DataCard'
import { EmptyState } from '@/components/common/EmptyState'
import { GaugeChart } from '@/components/common/GaugeChart'
import { OverdueBadge } from '@/components/common/OverdueBadge'
import { ProgressBar } from '@/components/common/ProgressBar'
import { RatingBadge } from '@/components/common/RatingBadge'
import { StatCard } from '@/components/common/StatCard'
import { StatusBadge } from '@/components/common/StatusBadge'
import { PageHeader } from '@/components/layout/PageHeader'
import { PROJECT_STATUSES } from '@/constants/statuses'
import { usePermissions } from '@/data/authStore'
import { useAssessments } from '@/data/repositories/assessments'
import { useEmployees } from '@/data/repositories/employees'
import { useProjects } from '@/data/repositories/projects'
import { DEADLINE_TEXT_CLASS, getDeadlineState } from '@/lib/deadline'
import { formatDate, formatScore } from '@/lib/format'
import { averageScore, getRating } from '@/lib/scoring'

export function DashboardPage() {
  const projects = useProjects()
  const employees = useEmployees()
  // Untuk Karyawan isinya hanya penilaian miliknya (RLS, migrations/0011),
  // jadi kartu KPI ditampilkan sebagai statistik pribadi, bukan perusahaan.
  const assessments = useAssessments()
  const { isEditor } = usePermissions()

  const ongoingCount = projects.filter((p) => p.status === 'Ongoing').length

  const now = new Date()
  const assessmentsThisMonth = assessments.filter((a) => isSameMonth(parseISO(a.createdAt), now))
  const assessedThisMonthIds = new Set(assessmentsThisMonth.map((a) => a.employeeId))
  const belumDinilai = employees.filter((e) => !assessedThisMonthIds.has(e.id)).length

  const scoresByEmployee = new Map<string, number[]>()
  for (const assessment of assessments) {
    const scores = scoresByEmployee.get(assessment.employeeId) ?? []
    scores.push(assessment.totalScore)
    scoresByEmployee.set(assessment.employeeId, scores)
  }
  const topPerformerCount = [...scoresByEmployee.values()].filter(
    (scores) => getRating(averageScore(scores)) === 'Top Performer',
  ).length

  const latestOwn = [...assessments].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]

  const avgSkorKpi = averageScore(assessments.map((a) => a.totalScore))
  const avgRating = getRating(avgSkorKpi)

  const statusCounts = PROJECT_STATUSES.map((status) => ({
    status,
    count: projects.filter((p) => p.status === status).length,
  })).filter((entry) => entry.count > 0)

  const recentProjects = [...projects]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5)

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Overview performa project & karyawan" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Project"
          value={projects.length}
          subtitle={`${ongoingCount} Ongoing`}
          icon={FolderKanban}
          iconClassName="bg-blue-500/10 text-blue-600"
        />
        <StatCard
          label="Total Karyawan"
          value={employees.length}
          subtitle="Aktif"
          icon={Users}
          iconClassName="bg-purple-500/10 text-purple-600"
        />
        {isEditor ? (
          <>
            <StatCard
              label="KPI Dinilai Bulan Ini"
              value={assessmentsThisMonth.length}
              subtitle={`${belumDinilai} belum dinilai`}
              icon={BarChart3}
              iconClassName="bg-emerald-500/10 text-emerald-600"
            />
            <StatCard
              label="Top Performer"
              value={topPerformerCount}
              subtitle="Skor >= 90"
              icon={Trophy}
              iconClassName="bg-amber-500/10 text-amber-600"
            />
          </>
        ) : (
          <>
            <StatCard
              label="Penilaian KPI Saya"
              value={assessments.length}
              subtitle={latestOwn ? `Terakhir: ${latestOwn.periode}` : 'Belum pernah dinilai'}
              icon={BarChart3}
              iconClassName="bg-emerald-500/10 text-emerald-600"
            />
            <StatCard
              label="Skor Terakhir Saya"
              value={latestOwn ? formatScore(latestOwn.totalScore) : '-'}
              subtitle={latestOwn ? latestOwn.rating : 'Belum ada penilaian'}
              icon={Trophy}
              iconClassName="bg-amber-500/10 text-amber-600"
            />
          </>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DataCard title={isEditor ? 'Rata-rata Skor KPI' : 'Rata-rata Skor KPI Saya'}>
          <div className="flex flex-col items-center gap-3 py-2">
            <GaugeChart value={avgSkorKpi} />
            <RatingBadge rating={avgRating} />
          </div>
        </DataCard>

        <DataCard title="Distribusi Status Project">
          {statusCounts.length === 0 ? (
            <EmptyState title="Belum ada data project." />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={statusCounts}>
                <XAxis dataKey="status" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {statusCounts.map((entry) => (
                    <Cell key={entry.status} fill={`var(--status-${entry.status.toLowerCase()})`} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </DataCard>
      </div>

      <DataCard
        className="mt-4"
        title="Project Terbaru"
        action={
          <Link to="/projects" className="text-sm font-medium text-primary hover:underline">
            Lihat Semua →
          </Link>
        }
      >
        {recentProjects.length === 0 ? (
          <EmptyState title="Belum ada project." />
        ) : (
          <div className="flex flex-col divide-y divide-border">
            {recentProjects.map((project) => (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">{project.nama}</p>
                  <p className={`text-xs ${DEADLINE_TEXT_CLASS[getDeadlineState(project.deadline, project.status)]}`}>
                    Deadline: {formatDate(project.deadline)}
                  </p>
                </div>
                <div className="flex items-center gap-3 sm:w-48">
                  <ProgressBar value={project.completionRate} className="flex-1" />
                  <span className="w-10 shrink-0 text-right text-xs font-medium text-foreground">
                    {project.completionRate}%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <OverdueBadge project={project} />
                  <StatusBadge status={project.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </DataCard>
    </>
  )
}

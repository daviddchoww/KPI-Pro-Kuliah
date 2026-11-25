import { format, isSameMonth, parseISO } from 'date-fns'
import { id as localeId } from 'date-fns/locale'
import { ArrowRight, BarChart3, ChevronRight, FolderKanban, Trophy, Users } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Link, Navigate } from 'react-router-dom'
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
import { GaugeChart } from '@/components/common/GaugeChart'
import { OverdueBadge } from '@/components/common/OverdueBadge'
import { ProgressBar } from '@/components/common/ProgressBar'
import { RatingBadge } from '@/components/common/RatingBadge'
import { StatCard } from '@/components/common/StatCard'
import { ScoreBadge } from '@/components/common/ScoreBadge'
import { StatusBadge } from '@/components/common/StatusBadge'
import { metricsOrEmpty, useAllProjectMetrics, useRefreshPhaseScores } from '@/data/repositories/phases'
import { PageHeader } from '@/components/layout/PageHeader'
import { PROJECT_STATUSES } from '@/constants/statuses'
import { useCurrentEmployee, usePermissions } from '@/data/authStore'
import { EmployeeDashboard } from '@/features/dashboard/EmployeeDashboard'
import { useAssessments } from '@/data/repositories/assessments'
import { useEmployees } from '@/data/repositories/employees'
import { useProjects } from '@/data/repositories/projects'
import { DEADLINE_TEXT_CLASS, getDeadlineState } from '@/lib/deadline'
import { formatDate } from '@/lib/format'
import { averageScore, getRating } from '@/lib/scoring'
import { useReducedMotion } from '@/lib/useReducedMotion'

export function DashboardPage() {
  const { isEditor, isSupervisor } = usePermissions()
  // Supervisor tidak dinilai KPI: halaman utamanya antrean konfirmasi laporan.
  if (isSupervisor) return <Navigate to="/konfirmasi-laporan" replace />
  return isEditor ? <EditorDashboard /> : <EmployeeDashboard />
}

function EditorDashboard() {
  const reduceMotion = useReducedMotion()
  const currentEmployee = useCurrentEmployee()
  const projects = useProjects()
  const employees = useEmployees()
  const projectMetrics = useAllProjectMetrics()
  useRefreshPhaseScores()
  // Admin & HR/PM tidak dinilai KPI (migrations/0016): statistik KPI hanya
  // menghitung karyawan ber-role employee.
  const assessedEmployees = employees.filter((e) => e.role === 'employee')
  const assessedIds = new Set(assessedEmployees.map((e) => e.id))
  const assessments = useAssessments().filter((a) => assessedIds.has(a.employeeId))

  const ongoingCount = projects.filter((p) => p.status === 'Ongoing').length

  const now = new Date()
  const assessmentsThisMonth = assessments.filter((a) => isSameMonth(parseISO(a.createdAt), now))
  const assessedThisMonthIds = new Set(assessmentsThisMonth.map((a) => a.employeeId))
  const belumDinilai = assessedEmployees.filter((e) => !assessedThisMonthIds.has(e.id)).length

  const scoresByEmployee = new Map<string, number[]>()
  for (const assessment of assessments) {
    const scores = scoresByEmployee.get(assessment.employeeId) ?? []
    scores.push(assessment.totalScore)
    scoresByEmployee.set(assessment.employeeId, scores)
  }
  const topPerformerCount = [...scoresByEmployee.values()].filter(
    (scores) => getRating(averageScore(scores)) === 'Top Performer',
  ).length

  const avgSkorKpi = averageScore(assessments.map((a) => a.totalScore))
  const avgRating = getRating(avgSkorKpi)

  const statusCounts = PROJECT_STATUSES.map((status) => ({
    status,
    count: projects.filter((p) => p.status === status).length,
  })).filter((entry) => entry.count > 0)

  const recentProjects = [...projects]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5)

  const firstName = currentEmployee?.nama.split(' ')[0]

  return (
    <>
      <PageHeader
        eyebrow={format(now, 'EEEE, d MMMM yyyy', { locale: localeId })}
        title={firstName ? `${greeting(now)}, ${firstName}` : 'Dashboard'}
        subtitle="Ringkasan performa project & karyawan."
        action={
          <Link to="/kpi/new" className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-card transition-colors hover:bg-primary/90">
            <BarChart3 className="size-4" aria-hidden="true" />
            Nilai KPI
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Project"
          value={projects.length}
          subtitle={`${ongoingCount} sedang berjalan`}
          icon={FolderKanban}
          tone="info"
        />
        <StatCard
          label="Total Karyawan"
          value={employees.length}
          subtitle={`${assessedEmployees.length} dinilai KPI`}
          icon={Users}
          tone="violet"
        />
        <StatCard
          label="KPI Dinilai Bulan Ini"
          value={assessmentsThisMonth.length}
          subtitle={belumDinilai > 0 ? `${belumDinilai} karyawan belum dinilai` : 'Semua sudah dinilai'}
          icon={BarChart3}
          tone="primary"
          progress={
            assessedEmployees.length > 0
              ? (assessedThisMonthIds.size / assessedEmployees.length) * 100
              : 0
          }
        />
        <StatCard
          label="Top Performer"
          value={topPerformerCount}
          subtitle="Rata-rata skor ≥ 90"
          icon={Trophy}
          tone="accent"
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <DataCard
          title="Rata-rata Skor KPI"
          description="Semua penilaian karyawan"
          className="lg:col-span-5 xl:col-span-4"
        >
          <div className="flex flex-col items-center gap-4 py-1">
            <GaugeChart value={avgSkorKpi} />
            <RatingBadge rating={avgRating} />
            <dl className="mt-2 grid w-full grid-cols-2 divide-x divide-border rounded-xl border border-border bg-muted/40 text-center">
              <div className="px-3 py-3">
                <dt className="text-xs text-muted-foreground">Penilaian</dt>
                <dd className="tabular mt-0.5 text-lg font-bold text-foreground">{assessments.length}</dd>
              </div>
              <div className="px-3 py-3">
                <dt className="text-xs text-muted-foreground">Dinilai</dt>
                <dd className="tabular mt-0.5 text-lg font-bold text-foreground">
                  {scoresByEmployee.size}/{assessedEmployees.length}
                </dd>
              </div>
            </dl>
          </div>
        </DataCard>

        <DataCard
          title="Distribusi Status Project"
          description={`${projects.length} project`}
          className="lg:col-span-7 xl:col-span-8"
        >
          {statusCounts.length === 0 ? (
            <EmptyState icon={FolderKanban} title="Belum ada data project." />
          ) : (
            <div role="img" aria-label={statusCounts.map((s) => `${s.status} ${s.count}`).join(', ')}>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={statusCounts} margin={{ top: 24, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={chartGridStroke} strokeDasharray="4 4" />
                  <XAxis dataKey="status" tick={chartAxisTick} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={chartAxisTick} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: 'var(--muted)', opacity: 0.6 }}
                    contentStyle={chartTooltipStyle}
                    labelStyle={chartTooltipLabelStyle}
                    itemStyle={chartTooltipItemStyle}
                    formatter={(value) => [value, 'Project']}
                  />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={64} isAnimationActive={!reduceMotion}>
                    <LabelList dataKey="count" position="top" className="fill-foreground text-xs font-bold" />
                    {statusCounts.map((entry) => (
                      <Cell key={entry.status} fill={`var(--status-${entry.status.toLowerCase()})`} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </DataCard>
      </div>

      <DataCard
        className="mt-4"
        title="Project Terbaru"
        description="5 project terakhir dibuat"
        action={
          <Link
            to="/projects"
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-primary transition-colors hover:bg-primary/10"
          >
            Lihat semua
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        }
      >
        {recentProjects.length === 0 ? (
          <EmptyState icon={FolderKanban} title="Belum ada project." />
        ) : (
          <ul className="-mx-3 flex flex-col">
            {recentProjects.map((project) => (
              <li key={project.id}>
                <Link
                  to={`/projects/${project.id}`}
                  className="group flex flex-col gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-muted/60 sm:flex-row sm:items-center sm:gap-4"
                >
                  <span className="hidden size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary sm:flex">
                    <FolderKanban className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-foreground">{project.nama}</p>
                    <p className={`text-xs ${DEADLINE_TEXT_CLASS[getDeadlineState(project.deadline, project.status)]}`}>
                      Deadline {formatDate(project.deadline)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 sm:w-52">
                    <ProgressBar value={metricsOrEmpty(projectMetrics, project.id).completion} className="flex-1" label={`Progress ${project.nama}`} />
                    <span className="tabular w-10 shrink-0 text-right text-xs font-bold text-foreground">
                      {metricsOrEmpty(projectMetrics, project.id).completion}%
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:w-52 sm:justify-end">
                    <ScoreBadge value={metricsOrEmpty(projectMetrics, project.id).nilai} emptyLabel="" />
                    <OverdueBadge project={project} />
                    <StatusBadge status={project.status} />
                  </div>
                  <ChevronRight
                    className="hidden size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 sm:block"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </DataCard>
    </>
  )
}

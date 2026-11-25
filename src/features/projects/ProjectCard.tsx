import { CalendarClock } from 'lucide-react'
import { Link } from 'react-router-dom'
import { OverdueBadge } from '@/components/common/OverdueBadge'
import { ProgressBar } from '@/components/common/ProgressBar'
import { ScoreBadge } from '@/components/common/ScoreBadge'
import { StatusBadge } from '@/components/common/StatusBadge'
import { cardClass } from '@/components/ui/card'
import type { ProjectMetrics } from '@/data/repositories/phases'
import type { Project } from '@/data/types'
import { cn } from '@/lib/cn'
import { DEADLINE_TEXT_CLASS, getDeadlineState } from '@/lib/deadline'
import { formatDate } from '@/lib/format'

interface ProjectCardProps {
  project: Project
  /** Nilai & completion otomatis dari tahapan (repositories/phases). */
  metrics: ProjectMetrics
}

export function ProjectCard({ project, metrics }: ProjectCardProps) {
  return (
    <Link
      to={`/projects/${project.id}`}
      className={cn(
        cardClass,
        'group block p-5 transition-[box-shadow,border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-raised',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-bold tracking-tight text-foreground">{project.nama}</h3>
        <StatusBadge status={project.status} />
      </div>
      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{project.deskripsi}</p>

      <div className="mt-4 flex items-center justify-between gap-2">
        <ScoreBadge label="Nilai" value={metrics.nilai} />
        <span className="text-xs text-muted-foreground">
          {metrics.tahapanDinilai}/{metrics.totalTahapan} tahapan dinilai
        </span>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Completion Rate</span>
        <span className="tabular font-semibold text-foreground">{metrics.completion}%</span>
      </div>
      <ProgressBar value={metrics.completion} className="mt-1.5" label={`Completion ${project.nama}`} />

      <div className="mt-4 flex items-center justify-between gap-2 text-xs">
        <span className={cn('inline-flex items-center gap-1', DEADLINE_TEXT_CLASS[getDeadlineState(project.deadline, project.status)])}>
          <CalendarClock className="size-3.5" aria-hidden="true" />
          Deadline {formatDate(project.deadline)}
        </span>
        <OverdueBadge project={project} />
      </div>
    </Link>
  )
}

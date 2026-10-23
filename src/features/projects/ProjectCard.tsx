import { Link } from 'react-router-dom'
import { OverdueBadge } from '@/components/common/OverdueBadge'
import { ProgressBar } from '@/components/common/ProgressBar'
import { StatusBadge } from '@/components/common/StatusBadge'
import type { Project } from '@/data/types'
import { DEADLINE_TEXT_CLASS, getDeadlineState } from '@/lib/deadline'
import { formatDate } from '@/lib/format'

interface ProjectCardProps {
  project: Project
}

export function ProjectCard({ project }: ProjectCardProps) {
  return (
    <Link
      to={`/projects/${project.id}`}
      className="block rounded-xl border border-border bg-surface p-5 transition hover:border-primary/40 hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-foreground">{project.nama}</h3>
        <StatusBadge status={project.status} />
      </div>
      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{project.deskripsi}</p>

      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Completion Rate</span>
        <span className="font-medium text-foreground">{project.completionRate}%</span>
      </div>
      <ProgressBar value={project.completionRate} className="mt-1.5" />

      <div className="mt-4 flex items-center justify-between gap-2 text-xs">
        <span className={DEADLINE_TEXT_CLASS[getDeadlineState(project.deadline, project.status)]}>
          Deadline: {formatDate(project.deadline)}
        </span>
        <OverdueBadge project={project} />
      </div>
    </Link>
  )
}

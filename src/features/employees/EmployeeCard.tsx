import { Link } from 'react-router-dom'
import { Avatar } from '@/components/common/Avatar'
import { RoleBadge } from '@/components/common/RoleBadge'
import { usePermissions } from '@/data/authStore'
import { useEmployeeAverageScore } from '@/data/repositories/assessments'
import type { Employee } from '@/data/types'

interface EmployeeCardProps {
  employee: Employee
}

export function EmployeeCard({ employee }: EmployeeCardProps) {
  const avgScore = useEmployeeAverageScore(employee.id)
  const { isEditor } = usePermissions()

  return (
    <Link
      to={`/karyawan/${employee.id}`}
      className="flex items-center gap-4 rounded-xl border border-border bg-surface p-5 transition hover:border-primary/40 hover:shadow-sm"
    >
      <Avatar name={employee.nama} size="lg" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate font-semibold text-foreground">{employee.nama}</p>
          <RoleBadge role={employee.role} />
        </div>
        <p className="mt-0.5 truncate text-sm text-muted-foreground">
          {employee.posisi} · {employee.departemen}
        </p>
        {isEditor && employee.email && (
          <p className="truncate text-xs text-muted-foreground">{employee.email}</p>
        )}
      </div>
      <div className="flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-primary text-lg font-bold text-primary">
        {avgScore === null ? '-' : Math.round(avgScore)}
      </div>
    </Link>
  )
}

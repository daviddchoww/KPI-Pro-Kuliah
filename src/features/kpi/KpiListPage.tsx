import { ClipboardList, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/common/Avatar'
import { EmptyState } from '@/components/common/EmptyState'
import { RatingBadge } from '@/components/common/RatingBadge'
import { SearchInput } from '@/components/common/SearchInput'
import { PageHeader } from '@/components/layout/PageHeader'
import { usePermissions } from '@/data/authStore'
import { useAssessments } from '@/data/repositories/assessments'
import { useEmployees } from '@/data/repositories/employees'
import { formatScore } from '@/lib/format'

export function KpiListPage() {
  const assessments = useAssessments()
  const employees = useEmployees()
  const { isEditor } = usePermissions()
  const [search, setSearch] = useState('')

  const rows = assessments
    .map((assessment) => ({
      assessment,
      employee: employees.find((e) => e.id === assessment.employeeId),
    }))
    .sort((a, b) => b.assessment.createdAt.localeCompare(a.assessment.createdAt))

  const query = search.trim().toLowerCase()
  const filtered = rows.filter(
    ({ assessment, employee }) =>
      (employee?.nama.toLowerCase().includes(query) ?? false) ||
      assessment.periode.toLowerCase().includes(query),
  )

  return (
    <>
      <PageHeader
        title="KPI Karyawan"
        subtitle={
          isEditor
            ? 'Penilaian performa karyawan oleh manager'
            : 'Penilaian KPI Anda (penilaian karyawan lain bersifat rahasia)'
        }
        action={
          isEditor && (
            <Link
              to="/kpi/new"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="size-4" />
              Buat Penilaian
            </Link>
          )
        }
      />

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Cari nama karyawan atau periode..."
        className="mb-6 max-w-md"
      />

      {filtered.length === 0 ? (
        <EmptyState icon={ClipboardList} title="Tidak ada penilaian yang cocok." />
      ) : (
        <div className="space-y-3">
          {filtered.map(({ assessment, employee }) => (
            <Link
              key={assessment.id}
              to={`/kpi/${assessment.id}`}
              className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4 transition hover:border-primary/40 hover:shadow-sm"
            >
              <Avatar name={employee?.nama ?? '?'} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-foreground">
                  {employee?.nama ?? 'Karyawan tidak ditemukan'}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {employee?.posisi} · Periode: {assessment.periode}
                </p>
              </div>
              <span className="shrink-0 text-2xl font-bold text-foreground">
                {formatScore(assessment.totalScore)}
              </span>
              <RatingBadge rating={assessment.rating} />

            </Link>
          ))}
        </div>
      )}
    </>
  )
}

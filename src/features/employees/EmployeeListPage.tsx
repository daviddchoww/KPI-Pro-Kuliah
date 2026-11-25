import { Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { SearchInput } from '@/components/common/SearchInput'
import { PageHeader } from '@/components/layout/PageHeader'
import { usePermissions } from '@/data/authStore'
import { useEmployees } from '@/data/repositories/employees'
import { EmployeeCard } from '@/features/employees/EmployeeCard'
import { EmployeeFormDialog } from '@/features/employees/EmployeeFormDialog'
import { PendingApprovalCard } from '@/features/employees/PendingApprovalCard'

export function EmployeeListPage() {
  const employees = useEmployees()
  const { isEditor, isAdmin } = usePermissions()
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  // Dikirim EmployeeDetailPage kalau karyawan terhapus tapi akun login-nya gagal dihapus.
  const warning = (useLocation().state as { warning?: string } | null)?.warning

  const query = search.trim().toLowerCase()
  const filtered = employees.filter(
    (e) =>
      e.nama.toLowerCase().includes(query) ||
      e.posisi.toLowerCase().includes(query) ||
      e.departemen.toLowerCase().includes(query),
  )

  return (
    <>
      <PageHeader
        title="Karyawan"
        subtitle="Kelola data karyawan perusahaan"
        action={
          isEditor && (
            <button
              type="button"
              onClick={() => setFormOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="size-4" />
              Tambah Karyawan
            </button>
          )
        }
      />

      {warning && (
        <p className="mb-4 rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning-foreground">
          {warning}
        </p>
      )}

      {isAdmin && <PendingApprovalCard />}

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Cari nama, posisi, departemen..."
        className="mb-6 max-w-md"
      />

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="Tidak ada karyawan yang cocok." />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((employee) => (
            <EmployeeCard key={employee.id} employee={employee} />
          ))}
        </div>
      )}

      <EmployeeFormDialog open={formOpen} onOpenChange={setFormOpen} employee={null} />
    </>
  )
}

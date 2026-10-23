import { Check, UserPlus, X } from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '@/components/common/Avatar'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataCard } from '@/components/common/DataCard'
import { deleteEmployee, updateEmployee, usePendingEmployees } from '@/data/repositories/employees'
import type { Employee } from '@/data/types'
import { formatDate } from '@/lib/format'

/**
 * Daftar akun hasil Sign Up yang belum disetujui (khusus Admin). Setujui =
 * role jadi Karyawan (bisa dinaikkan lagi lewat Edit); Tolak = hapus baris
 * employees-nya sehingga akun itu tetap tidak bisa melihat data apa pun.
 */
export function PendingApprovalCard() {
  const pending = usePendingEmployees()
  const [rejectTarget, setRejectTarget] = useState<Employee | null>(null)

  if (pending.length === 0) return null

  return (
    <DataCard
      title={`Menunggu Persetujuan (${pending.length})`}
      className="mb-6 border-amber-500/40"
    >
      <p className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <UserPlus className="size-4 shrink-0" />
        Akun ini mendaftar sendiri dan belum bisa melihat data. Setujui hanya jika benar karyawan.
      </p>
      <div className="space-y-3">
        {pending.map((employee) => (
          <div
            key={employee.id}
            className="flex flex-col gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={employee.nama} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{employee.nama}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {employee.email || '-'} · daftar {formatDate(employee.tanggalBergabung)}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => updateEmployee(employee.id, { role: 'employee' })}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <Check className="size-4" />
                Setujui
              </button>
              <button
                type="button"
                onClick={() => setRejectTarget(employee)}
                className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm font-medium text-destructive hover:bg-destructive/10"
              >
                <X className="size-4" />
                Tolak
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={rejectTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null)
        }}
        title={`Tolak pendaftaran "${rejectTarget?.nama ?? ''}"?`}
        description="Akun ini tetap bisa login, tetapi tidak akan bisa melihat data apa pun."
        confirmLabel="Tolak"
        onConfirm={() => {
          if (rejectTarget) deleteEmployee(rejectTarget.id)
        }}
      />
    </DataCard>
  )
}

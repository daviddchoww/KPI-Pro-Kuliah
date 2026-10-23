import { zodResolver } from '@hookform/resolvers/zod'
import { format } from 'date-fns'
import { Clock, Plus } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { DataCard } from '@/components/common/DataCard'
import { usePermissions } from '@/data/authStore'
import { useEmployees } from '@/data/repositories/employees'
import { createManHour, useManHoursByProject } from '@/data/repositories/manHours'
import type { Project } from '@/data/types'
import { formatDate } from '@/lib/format'

const manHourSchema = z.object({
  employeeId: z.string().min(1, 'Pilih karyawan'),
  tanggal: z.string().min(1, 'Tanggal wajib diisi'),
  jam: z.number().min(0.5, 'Jam harus lebih dari 0'),
  keterangan: z.string(),
})

type ManHourFormValues = z.infer<typeof manHourSchema>

// Tanggal lokal, bukan toISOString() (UTC): di WIB sebelum jam 07.00 hasil UTC
// masih tanggal kemarin.
function today(): string {
  return format(new Date(), 'yyyy-MM-dd')
}

function emptyValues(): ManHourFormValues {
  return { employeeId: '', tanggal: today(), jam: 1, keterangan: '' }
}

interface ManHourCardProps {
  project: Project
}

export function ManHourCard({ project }: ManHourCardProps) {
  const entries = useManHoursByProject(project.id)
  const employees = useEmployees()
  const { isEditor } = usePermissions()
  const [formOpen, setFormOpen] = useState(false)

  const members = employees.filter((e) => project.memberIds.includes(e.id))
  const totalJam = entries.reduce((sum, e) => sum + e.jam, 0)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ManHourFormValues>({
    resolver: zodResolver(manHourSchema),
    defaultValues: emptyValues(),
  })

  function onSubmit(values: ManHourFormValues) {
    createManHour(project.id, values)
    reset(emptyValues())
    setFormOpen(false)
  }

  return (
    <DataCard
      title="Man Hour"
      action={
        isEditor && (
          <button
            type="button"
            onClick={() => setFormOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted"
          >
            <Plus className="size-4" />
            Tambah Jam Kerja
          </button>
        )
      }
    >
      <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
        <Clock className="size-4" />
        <span>
          Total: <span className="font-medium text-foreground">{totalJam}</span> jam
        </span>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mt-4 space-y-3 rounded-lg border border-border p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="manhour-employee" className="text-sm font-medium text-foreground">
                Karyawan
              </label>
              <select
                id="manhour-employee"
                {...register('employeeId')}
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Pilih Karyawan</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nama}
                  </option>
                ))}
              </select>
              {errors.employeeId && (
                <p className="mt-1 text-xs text-destructive">{errors.employeeId.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="manhour-tanggal" className="text-sm font-medium text-foreground">
                Tanggal
              </label>
              <input
                id="manhour-tanggal"
                type="date"
                {...register('tanggal')}
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {errors.tanggal && (
                <p className="mt-1 text-xs text-destructive">{errors.tanggal.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="manhour-jam" className="text-sm font-medium text-foreground">
              Jam
            </label>
            <input
              id="manhour-jam"
              type="number"
              min={0}
              step={0.5}
              {...register('jam', { valueAsNumber: true })}
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {errors.jam && <p className="mt-1 text-xs text-destructive">{errors.jam.message}</p>}
          </div>

          <div>
            <label htmlFor="manhour-keterangan" className="text-sm font-medium text-foreground">
              Keterangan
            </label>
            <input
              id="manhour-keterangan"
              {...register('keterangan')}
              placeholder="Mengerjakan apa?"
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                reset(emptyValues())
                setFormOpen(false)
              }}
              className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Simpan
            </button>
          </div>
        </form>
      )}

      <div className="mt-4 border-t border-border pt-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Riwayat Jam Kerja
        </p>
        {entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada jam kerja tercatat.</p>
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => {
              const employee = employees.find((e) => e.id === entry.employeeId)
              return (
                <div key={entry.id} className="flex items-start justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate text-foreground">{employee?.nama ?? '-'}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatDate(entry.tanggal)}
                      {entry.keterangan && <> · {entry.keterangan}</>}
                    </p>
                  </div>
                  <span className="shrink-0 font-medium text-foreground">{entry.jam} jam</span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </DataCard>
  )
}

import { zodResolver } from '@hookform/resolvers/zod'
import { AlertTriangle, DollarSign, Plus } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { DataCard } from '@/components/common/DataCard'
import { ProgressBar } from '@/components/common/ProgressBar'
import { EXPENSE_CATEGORIES } from '@/constants/categories'
import { createExpense, useExpensesByProject } from '@/data/repositories/expenses'
import type { Project } from '@/data/types'
import { formatDate, formatPercent, formatRupiah } from '@/lib/format'

const expenseSchema = z.object({
  tanggal: z.string().min(1, 'Tanggal wajib diisi'),
  nominal: z.number().min(1, 'Jumlah harus lebih dari 0'),
  kategori: z.enum(['SDM', 'Infrastruktur', 'Lisensi', 'Marketing', 'Operasional', 'Lainnya']),
  dilaporkanOleh: z.string(),
  keterangan: z.string(),
})

type ExpenseFormValues = z.infer<typeof expenseSchema>

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

function emptyValues(): ExpenseFormValues {
  return { tanggal: today(), nominal: 0, kategori: 'Lainnya', dilaporkanOleh: '', keterangan: '' }
}

interface BudgetCardProps {
  project: Project
}

export function BudgetCard({ project }: BudgetCardProps) {
  const expenses = useExpensesByProject(project.id)
  const [formOpen, setFormOpen] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: emptyValues(),
  })

  const percentUsed = project.budget > 0 ? (project.budgetTerpakai / project.budget) * 100 : 0
  const overBudget = project.budgetTerpakai > project.budget

  function onSubmit(values: ExpenseFormValues) {
    createExpense(project.id, values)
    reset(emptyValues())
    setFormOpen(false)
  }

  return (
    <DataCard
      title="Budget"
      action={
        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted"
        >
          <Plus className="size-4" />
          Tambah Laporan
        </button>
      }
    >
      <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
        <DollarSign className="size-4" />
        <span>Terpakai: {formatRupiah(project.budgetTerpakai)}</span>
        <span className="ml-auto">Total: {formatRupiah(project.budget)}</span>
      </div>
      <ProgressBar value={Math.min(percentUsed, 100)} barClassName={overBudget ? 'bg-destructive' : undefined} />
      <p className="mt-1 text-xs text-muted-foreground">{formatPercent(percentUsed)} terpakai</p>
      {overBudget && (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-destructive">
          <AlertTriangle className="size-3.5" />
          Melebihi budget
        </p>
      )}

      {formOpen && (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mt-4 space-y-3 rounded-lg border border-border p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="expense-tanggal" className="text-sm font-medium text-foreground">
                Tanggal
              </label>
              <input
                id="expense-tanggal"
                type="date"
                {...register('tanggal')}
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {errors.tanggal && (
                <p className="mt-1 text-xs text-destructive">{errors.tanggal.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="expense-nominal" className="text-sm font-medium text-foreground">
                Jumlah (Rp)
              </label>
              <input
                id="expense-nominal"
                type="number"
                min={0}
                step={1}
                {...register('nominal', { valueAsNumber: true })}
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {errors.nominal && (
                <p className="mt-1 text-xs text-destructive">{errors.nominal.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="expense-kategori" className="text-sm font-medium text-foreground">
                Kategori
              </label>
              <select
                id="expense-kategori"
                {...register('kategori')}
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {EXPENSE_CATEGORIES.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="expense-oleh" className="text-sm font-medium text-foreground">
                Dilaporkan oleh
              </label>
              <input
                id="expense-oleh"
                {...register('dilaporkanOleh')}
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div>
            <label htmlFor="expense-keterangan" className="text-sm font-medium text-foreground">
              Keterangan
            </label>
            <input
              id="expense-keterangan"
              {...register('keterangan')}
              placeholder="Digunakan untuk apa?"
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
          Riwayat Pengeluaran
        </p>
        {expenses.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada pengeluaran.</p>
        ) : (
          <div className="space-y-3">
            {expenses.map((e) => (
              <div key={e.id} className="flex items-start justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate text-foreground">{e.keterangan || '-'}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatDate(e.tanggal)} ·{' '}
                    <span className="rounded-full bg-muted px-2 py-0.5">{e.kategori}</span>
                    {e.dilaporkanOleh && <> · {e.dilaporkanOleh}</>}
                  </p>
                </div>
                <span className="shrink-0 font-medium text-destructive">
                  - {formatRupiah(e.nominal)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </DataCard>
  )
}

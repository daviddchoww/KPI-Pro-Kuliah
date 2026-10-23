import { Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataCard } from '@/components/common/DataCard'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/layout/PageHeader'
import { Switch } from '@/components/ui/switch'
import { usePermissions } from '@/data/authStore'
import { deleteCriteria, updateCriteria, useCriteria } from '@/data/repositories/criteria'
import type { KpiCriteria } from '@/data/types'
import { CriteriaFormDialog } from '@/features/criteria/CriteriaFormDialog'

export function CriteriaPage() {
  const criteria = useCriteria()
  const { isEditor } = usePermissions()
  const hardskill = criteria.filter((c) => c.tipe === 'hardskill')
  const softskill = criteria.filter((c) => c.tipe === 'softskill')

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<KpiCriteria | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<KpiCriteria | null>(null)

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(item: KpiCriteria) {
    setEditing(item)
    setFormOpen(true)
  }

  return (
    <>
      <PageHeader
        title="Kriteria KPI"
        subtitle="Kelola kriteria penilaian hardskill & softskill"
        action={
          isEditor && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="size-4" />
              Tambah Kriteria
            </button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <CriteriaColumn
          title="Hardskill"
          items={hardskill}
          isEditor={isEditor}
          onEdit={openEdit}
          onDelete={setDeleteTarget}
        />
        <CriteriaColumn
          title="Softskill"
          items={softskill}
          isEditor={isEditor}
          onEdit={openEdit}
          onDelete={setDeleteTarget}
        />
      </div>

      <CriteriaFormDialog open={formOpen} onOpenChange={setFormOpen} criteria={editing} />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title={`Hapus kriteria "${deleteTarget?.nama ?? ''}"?`}
        description="Penilaian KPI yang sudah ada tetap menyimpan skor kriteria ini apa adanya. Tindakan ini tidak dapat dibatalkan."
        onConfirm={() => {
          if (deleteTarget) deleteCriteria(deleteTarget.id)
        }}
      />
    </>
  )
}

interface CriteriaColumnProps {
  title: string
  items: KpiCriteria[]
  isEditor: boolean
  onEdit: (item: KpiCriteria) => void
  onDelete: (item: KpiCriteria) => void
}

function CriteriaColumn({ title, items, isEditor, onEdit, onDelete }: CriteriaColumnProps) {
  return (
    <DataCard title={`${title} (${items.length})`}>
      {items.length === 0 ? (
        <EmptyState icon={Star} title={`Belum ada kriteria ${title.toLowerCase()}`} />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="rounded-lg border border-border p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">{item.nama}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{item.deskripsi}</p>
                  <p className="mt-2 text-xs text-muted-foreground">Skor maks: {item.skorMaks}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {isEditor ? (
                    <Switch
                      checked={item.aktif}
                      onCheckedChange={(checked) => updateCriteria(item.id, { aktif: checked })}
                      aria-label={`Aktifkan kriteria ${item.nama}`}
                    />
                  ) : (
                    // Karyawan hanya melihat — label statis, bukan switch yang terlihat bisa diklik.
                    <span
                      className={
                        item.aktif
                          ? 'rounded-full bg-status-ongoing/10 px-2.5 py-0.5 text-xs font-medium text-status-ongoing'
                          : 'rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground'
                      }
                    >
                      {item.aktif ? 'Aktif' : 'Nonaktif'}
                    </span>
                  )}
                  {isEditor && (
                    <>
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                        aria-label={`Edit kriteria ${item.nama}`}
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        className="rounded-md p-1.5 text-destructive hover:bg-destructive/10"
                        aria-label={`Hapus kriteria ${item.nama}`}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </DataCard>
  )
}

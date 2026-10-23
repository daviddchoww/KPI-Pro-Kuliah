import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Dialog } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { createCriteria, updateCriteria, useCriteria } from '@/data/repositories/criteria';
import type { KpiCriteria } from '@/data/types';

const criteriaSchema = z.object({
  nama: z.string().trim().min(1, 'Nama wajib diisi'),
  deskripsi: z.string().trim(),
  tipe: z.enum(['hardskill', 'softskill']),
  aktif: z.boolean(),
});

type CriteriaFormValues = z.infer<typeof criteriaSchema>;

interface CriteriaFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  criteria: KpiCriteria | null;
}

export function CriteriaFormDialog({ open, onOpenChange, criteria }: CriteriaFormDialogProps) {
  const allCriteria = useCriteria();
  const isEdit = criteria !== null;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CriteriaFormValues>({
    resolver: zodResolver(criteriaSchema),
    defaultValues: { nama: '', deskripsi: '', tipe: 'hardskill', aktif: true },
  });

  useEffect(() => {
    if (!open) return;
    reset(
      criteria
        ? { nama: criteria.nama, deskripsi: criteria.deskripsi, tipe: criteria.tipe, aktif: criteria.aktif }
        : { nama: '', deskripsi: '', tipe: 'hardskill', aktif: true },
    );
  }, [open, criteria, reset]);

  const aktif = watch('aktif');

  function onSubmit(values: CriteriaFormValues) {
    if (criteria) {
      updateCriteria(criteria.id, values);
    } else {
      const sameType = allCriteria.filter((c) => c.tipe === values.tipe);
      const nextUrutan =
        sameType.length > 0 ? Math.max(...sameType.map((c) => c.urutan)) + 1 : 1;
      createCriteria({ ...values, urutan: nextUrutan });
    }
    onOpenChange(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? 'Edit Kriteria' : 'Tambah Kriteria'}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label htmlFor="criteria-nama" className="text-sm font-medium text-foreground">
            Nama
          </label>
          <input
            id="criteria-nama"
            {...register('nama')}
            className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {errors.nama && <p className="mt-1 text-xs text-destructive">{errors.nama.message}</p>}
        </div>

        <div>
          <label htmlFor="criteria-deskripsi" className="text-sm font-medium text-foreground">
            Deskripsi
          </label>
          <textarea
            id="criteria-deskripsi"
            {...register('deskripsi')}
            rows={2}
            placeholder="Pertanyaan panduan penilaian"
            className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div>
          <label htmlFor="criteria-tipe" className="text-sm font-medium text-foreground">
            Tipe
          </label>
          <select
            id="criteria-tipe"
            {...register('tipe')}
            className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="hardskill">Hardskill</option>
            <option value="softskill">Softskill</option>
          </select>
        </div>

        <div className="flex items-center justify-between">
          <label htmlFor="criteria-aktif" className="text-sm font-medium text-foreground">
            Aktif
          </label>
          <Switch id="criteria-aktif" checked={aktif} onCheckedChange={(checked) => setValue('aktif', checked)} />
        </div>

        <div>
          <label htmlFor="criteria-skor-maks" className="text-sm font-medium text-foreground">
            Skor maks
          </label>
          <input
            id="criteria-skor-maks"
            value={100}
            readOnly
            className="mt-1 w-full rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground"
          />
          {/* Skala penilaian (slider & rumus total skor) selalu 0-100, jadi nilainya
              dikunci — juga di database (migrations/0014). */}
          <p className="mt-1 text-xs text-muted-foreground">
            Skala penilaian tetap 0–100 untuk semua kriteria.
          </p>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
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
    </Dialog>
  );
}

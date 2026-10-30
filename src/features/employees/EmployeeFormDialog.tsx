import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Dialog } from '@/components/ui/dialog';
import { ROLE_LABELS } from '@/constants/statuses';
import { usePermissions } from '@/data/authStore';
import { createEmployee, isEmailTaken, updateEmployee } from '@/data/repositories/employees';
import type { Employee } from '@/data/types';

const employeeSchema = z.object({
  nama: z.string().trim().min(1, 'Nama wajib diisi'),
  email: z.string().trim().min(1, 'Email wajib diisi').email('Format email tidak valid'),
  posisi: z.string().trim(),
  departemen: z.string().trim(),
  role: z.enum(['employee', 'supervisor', 'manager', 'admin']),
  tanggalBergabung: z.string(),
});

type EmployeeFormValues = z.infer<typeof employeeSchema>;

function emptyValues(): EmployeeFormValues {
  return {
    nama: '',
    email: '',
    posisi: '',
    departemen: '',
    role: 'employee',
    tanggalBergabung: format(new Date(), 'yyyy-MM-dd'),
  };
}

interface EmployeeFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: Employee | null;
}

export function EmployeeFormDialog({ open, onOpenChange, employee }: EmployeeFormDialogProps) {
  const isEdit = employee !== null;
  const { isAdmin } = usePermissions();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: emptyValues(),
  });

  useEffect(() => {
    if (!open) return;
    reset(
      employee
        ? {
            nama: employee.nama,
            email: employee.email,
            posisi: employee.posisi,
            departemen: employee.departemen,
            role: employee.role,
            tanggalBergabung: employee.tanggalBergabung,
          }
        : emptyValues(),
    );
  }, [open, employee, reset]);

  function onSubmit(values: EmployeeFormValues) {
    if (isEmailTaken(values.email, employee?.id)) {
      setError('email', { message: 'Email sudah digunakan karyawan lain' });
      return;
    }

    if (employee) {
      updateEmployee(employee.id, values);
    } else {
      // authUserId ditautkan otomatis oleh trigger Postgres saat karyawan ini
      // sign up pakai email yang sama (lihat supabase/migrations/0004_auth_roles.sql).
      createEmployee({ ...values, authUserId: null });
    }
    onOpenChange(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? 'Edit Karyawan' : 'Tambah Karyawan'}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label htmlFor="employee-nama" className="text-sm font-medium text-foreground">
            Nama Lengkap
          </label>
          <input
            id="employee-nama"
            {...register('nama')}
            className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {errors.nama && <p className="mt-1 text-xs text-destructive">{errors.nama.message}</p>}
        </div>

        <div>
          <label htmlFor="employee-email" className="text-sm font-medium text-foreground">
            Email
          </label>
          <input
            id="employee-email"
            type="email"
            // Email karyawan yang sudah ada hanya boleh diubah Admin
            // (dikunci juga di database, migrations/0012).
            readOnly={isEdit && !isAdmin}
            {...register('email')}
            className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground read-only:bg-muted read-only:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {isEdit && !isAdmin && (
            <p className="mt-1 text-xs text-muted-foreground">Hanya Admin yang boleh mengubah email.</p>
          )}
          {errors.email && <p className="mt-1 text-xs text-destructive">{errors.email.message}</p>}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="employee-posisi" className="text-sm font-medium text-foreground">
              Jabatan/Posisi
            </label>
            <input
              id="employee-posisi"
              {...register('posisi')}
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label htmlFor="employee-departemen" className="text-sm font-medium text-foreground">
              Departemen
            </label>
            <input
              id="employee-departemen"
              {...register('departemen')}
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="employee-role" className="text-sm font-medium text-foreground">
              Role
            </label>
            {isAdmin ? (
              <select
                id="employee-role"
                {...register('role')}
                className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="employee">Karyawan</option>
                <option value="supervisor">Supervisor</option>
                <option value="manager">HR/PM</option>
                <option value="admin">Admin</option>
              </select>
            ) : (
              <>
                {/* Field tetap terkirim ke form state (RHF mengecualikan input
                    `disabled` dari values saat submit), cuma tidak bisa diubah. */}
                <input type="hidden" {...register('role')} />
                <div
                  id="employee-role"
                  className="mt-1 w-full rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground"
                >
                  {ROLE_LABELS[employee?.role ?? 'employee']}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Hanya Admin yang boleh mengubah role.
                </p>
              </>
            )}
          </div>
          <div>
            <label htmlFor="employee-tanggal" className="text-sm font-medium text-foreground">
              Tanggal Bergabung
            </label>
            <input
              id="employee-tanggal"
              type="date"
              {...register('tanggalBergabung')}
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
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
            Simpan Karyawan
          </button>
        </div>
      </form>
    </Dialog>
  );
}

import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ScoreSlider } from '@/components/common/ScoreSlider';
import { Dialog } from '@/components/ui/dialog';
import { PROJECT_STATUSES } from '@/constants/statuses';
import { assignEmployee } from '@/data/repositories/assignments';
import { useEmployees } from '@/data/repositories/employees';
import { createProject, updateProject } from '@/data/repositories/projects';
import type { Project } from '@/data/types';

const projectSchema = z.object({
  nama: z.string().trim().min(1, 'Nama wajib diisi'),
  deskripsi: z.string().trim(),
  status: z.enum(['Planning', 'Ongoing', 'Review', 'Revision', 'Completed', 'Delayed']),
  managerId: z.string(),
  tanggalMulai: z.string(),
  tanggalSelesai: z.string(),
  deadline: z.string(),
  qualityScore: z.number().min(0).max(100),
  teamPerformance: z.number().min(0).max(100),
  issueHandling: z.number().min(0).max(100),
  completionRate: z.number().min(0).max(100),
  memberIds: z.array(z.string()),
}).superRefine((values, ctx) => {
  // Format YYYY-MM-DD bisa dibandingkan sebagai teks. Aturan sama dengan
  // check constraint di database (migrations/0014).
  if (values.tanggalMulai && values.tanggalSelesai && values.tanggalSelesai < values.tanggalMulai) {
    ctx.addIssue({ code: 'custom', path: ['tanggalSelesai'], message: 'Tidak boleh sebelum tanggal mulai' });
  }
  if (values.tanggalMulai && values.deadline && values.deadline < values.tanggalMulai) {
    ctx.addIssue({ code: 'custom', path: ['deadline'], message: 'Tidak boleh sebelum tanggal mulai' });
  }
});

type ProjectFormValues = z.infer<typeof projectSchema>;

function emptyValues(): ProjectFormValues {
  return {
    nama: '',
    deskripsi: '',
    status: 'Planning',
    managerId: '',
    tanggalMulai: '',
    tanggalSelesai: '',
    deadline: '',
    qualityScore: 0,
    teamPerformance: 0,
    issueHandling: 0,
    completionRate: 0,
    memberIds: [],
  };
}

interface ProjectFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project | null;
}

export function ProjectFormDialog({ open, onOpenChange, project }: ProjectFormDialogProps) {
  const isEdit = project !== null;
  const employees = useEmployees();
  const managers = employees.filter((e) => e.role === 'manager' || e.role === 'admin');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: emptyValues(),
  });

  useEffect(() => {
    if (!open) return;
    reset(
      project
        ? {
            nama: project.nama,
            deskripsi: project.deskripsi,
            status: project.status,
            managerId: project.managerId ?? '',
            tanggalMulai: project.tanggalMulai ?? '',
            tanggalSelesai: project.tanggalSelesai ?? '',
            deadline: project.deadline ?? '',
            qualityScore: project.qualityScore,
            teamPerformance: project.teamPerformance,
            issueHandling: project.issueHandling,
            completionRate: project.completionRate,
            memberIds: project.memberIds,
          }
        : emptyValues(),
    );
  }, [open, project, reset]);

  const qualityScore = watch('qualityScore');
  const teamPerformance = watch('teamPerformance');
  const issueHandling = watch('issueHandling');
  const completionRate = watch('completionRate');
  const memberIds = watch('memberIds');

  function toggleMember(employeeId: string) {
    if (memberIds.includes(employeeId)) {
      setValue(
        'memberIds',
        memberIds.filter((id) => id !== employeeId),
      );
    } else {
      setValue('memberIds', [...memberIds, employeeId]);
    }
  }

  function onSubmit(values: ProjectFormValues) {
    const payload = {
      nama: values.nama,
      deskripsi: values.deskripsi,
      status: values.status,
      managerId: values.managerId || null,
      tanggalMulai: values.tanggalMulai || null,
      tanggalSelesai: values.tanggalSelesai || null,
      deadline: values.deadline || null,
      qualityScore: values.qualityScore,
      teamPerformance: values.teamPerformance,
      issueHandling: values.issueHandling,
      completionRate: values.completionRate,
      memberIds: values.memberIds,
    };

    if (project) {
      // Anggota tim tidak diubah dari form edit: masuk/keluar dicatat lewat
      // kartu Tim supaya tanggal penugasannya tersimpan (migrations/0017).
      const { memberIds: _memberIds, ...rest } = payload;
      updateProject(project.id, rest);
    } else {
      const tanggalMasuk = values.tanggalMulai || format(new Date(), 'yyyy-MM-dd');
      createProject(payload, (created) => {
        for (const employeeId of created.memberIds) {
          assignEmployee(created.id, employeeId, tanggalMasuk);
        }
      });
    }
    onOpenChange(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? 'Edit Project' : 'Tambah Project'}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label htmlFor="project-nama" className="text-sm font-medium text-foreground">
            Nama Project
          </label>
          <input
            id="project-nama"
            {...register('nama')}
            className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {errors.nama && <p className="mt-1 text-xs text-destructive">{errors.nama.message}</p>}
        </div>

        <div>
          <label htmlFor="project-deskripsi" className="text-sm font-medium text-foreground">
            Deskripsi
          </label>
          <textarea
            id="project-deskripsi"
            {...register('deskripsi')}
            rows={2}
            className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="project-status" className="text-sm font-medium text-foreground">
              Status
            </label>
            <select
              id="project-status"
              {...register('status')}
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="project-manager" className="text-sm font-medium text-foreground">
              HR/PM
            </label>
            <select
              id="project-manager"
              {...register('managerId')}
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">Pilih HR/PM</option>
              {managers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nama}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="project-mulai" className="text-sm font-medium text-foreground">
              Tanggal Mulai
            </label>
            <input
              id="project-mulai"
              type="date"
              {...register('tanggalMulai')}
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label htmlFor="project-selesai" className="text-sm font-medium text-foreground">
              Tanggal Selesai
            </label>
            <input
              id="project-selesai"
              type="date"
              {...register('tanggalSelesai')}
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {errors.tanggalSelesai && (
              <p className="mt-1 text-xs text-destructive">{errors.tanggalSelesai.message}</p>
            )}
          </div>
          <div>
            <label htmlFor="project-deadline" className="text-sm font-medium text-foreground">
              Deadline
            </label>
            <input
              id="project-deadline"
              type="date"
              {...register('deadline')}
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {errors.deadline && <p className="mt-1 text-xs text-destructive">{errors.deadline.message}</p>}
          </div>
        </div>

        <div className="space-y-3 rounded-lg border border-border p-3">
          <p className="text-sm font-medium text-foreground">Metrik Project</p>
          <ScoreSlider label="Quality Score" value={qualityScore} onChange={(v) => setValue('qualityScore', v)} />
          <ScoreSlider
            label="Team Performance"
            value={teamPerformance}
            onChange={(v) => setValue('teamPerformance', v)}
          />
          <ScoreSlider label="Issue Handling" value={issueHandling} onChange={(v) => setValue('issueHandling', v)} />
          <ScoreSlider
            label="Completion Rate"
            value={completionRate}
            onChange={(v) => setValue('completionRate', v)}
          />
        </div>

        {isEdit ? (
          <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
            Anggota tim dikelola di kartu <span className="font-medium text-foreground">Tim &amp; Penugasan</span>{' '}
            pada halaman project: tambah karyawan dengan tanggal masuk, keluarkan, atau pindahkan ke project lain.
          </p>
        ) : (
        <div>
          <p className="text-sm font-medium text-foreground">Anggota Tim</p>
          <p className="text-xs text-muted-foreground">Tercatat masuk sejak tanggal mulai project (atau hari ini).</p>
          <div className="mt-1 max-h-40 space-y-1 overflow-y-auto rounded-lg border border-border p-3">
            {employees.map((e) => (
              <label key={e.id} className="flex items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={memberIds.includes(e.id)}
                  onChange={() => toggleMember(e.id)}
                  className="accent-primary"
                />
                {e.nama}
              </label>
            ))}
          </div>
        </div>
        )}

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

-- =====================================================================
-- KPI Pro - Man Hour tracking
-- =====================================================================
-- Tabel baru untuk mencatat jam kerja karyawan per project. Diinput oleh
-- Admin/HR-PM saja (lihat 0006_rls_role_based.sql untuk aturan aksesnya).
-- =====================================================================

create table if not exists public.man_hours (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects  (id) on delete cascade,
  employee_id uuid not null references public.employees (id) on delete cascade,
  tanggal     date not null,
  jam         numeric(5, 2) not null check (jam > 0),
  keterangan  text not null default ''
);

create index if not exists man_hours_project_id_idx on public.man_hours (project_id);
create index if not exists man_hours_tanggal_idx    on public.man_hours (tanggal desc);

-- =====================================================================
-- KPI Pro (Performax) - skema awal
-- =====================================================================
-- Cara pakai: buka Supabase Dashboard -> SQL Editor -> tempel isi file
-- ini -> Run. Setelah itu jalankan ulang aplikasi; kalau tabel employees
-- masih kosong, aplikasi otomatis mengisi seed data (lihat
-- src/data/bootstrap.ts).
--
-- Nama kolom di sini WAJIB sama persis dengan src/data/supabaseMappers.ts.
-- Perilaku ON DELETE mengikuti asumsi di src/data/repositories/*.ts.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- employees
create table if not exists public.employees (
  id                uuid primary key default gen_random_uuid(),
  nama              text        not null,
  email             text        not null unique,
  posisi            text        not null default '',
  departemen        text        not null default '',
  role              text        not null default 'employee'
                                check (role in ('employee', 'manager')),
  tanggal_bergabung date
);

-- ---------------------------------------------------------------- projects
create table if not exists public.projects (
  id               uuid primary key default gen_random_uuid(),
  nama             text        not null,
  deskripsi        text        not null default '',
  status           text        not null default 'Planning'
                               check (status in ('Planning', 'Ongoing', 'Review',
                                                 'Revision', 'Completed', 'Delayed')),
  -- app melarang hapus karyawan yang masih jadi manager; SET NULL cuma jaring pengaman
  manager_id       uuid        references public.employees (id) on delete set null,
  tanggal_mulai    date,
  tanggal_selesai  date,
  deadline         date,
  budget           numeric(16, 2) not null default 0,
  budget_terpakai  numeric(16, 2) not null default 0,
  quality_score    integer     not null default 0 check (quality_score    between 0 and 100),
  team_performance integer     not null default 0 check (team_performance between 0 and 100),
  issue_handling   integer     not null default 0 check (issue_handling   between 0 and 100),
  completion_rate  integer     not null default 0 check (completion_rate  between 0 and 100),
  member_ids       uuid[]      not null default '{}',
  created_at       timestamptz not null default now()
);

create index if not exists projects_status_idx     on public.projects (status);
create index if not exists projects_created_at_idx on public.projects (created_at desc);

-- ---------------------------------------------------------- project_phases
create table if not exists public.project_phases (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid    not null references public.projects  (id) on delete cascade,
  nama       text    not null,
  bobot      numeric(5, 2) not null default 25 check (bobot    between 0 and 100),
  pic_id     uuid             references public.employees (id) on delete set null,
  deadline   date,
  status     text    not null default 'Not Started'
                     check (status in ('Not Started', 'In Progress', 'Done')),
  progress   integer not null default 0 check (progress between 0 and 100)
);

create index if not exists project_phases_project_id_idx on public.project_phases (project_id);

-- ---------------------------------------------------------------- expenses
create table if not exists public.expenses (
  id              uuid primary key default gen_random_uuid(),
  project_id      uuid not null references public.projects (id) on delete cascade,
  tanggal         date not null,
  nominal         numeric(16, 2) not null default 0,
  kategori        text not null default 'Lainnya'
                       check (kategori in ('SDM', 'Infrastruktur', 'Lisensi',
                                           'Marketing', 'Operasional', 'Lainnya')),
  dilaporkan_oleh text not null default '',
  keterangan      text not null default ''
);

create index if not exists expenses_project_id_idx on public.expenses (project_id);
create index if not exists expenses_tanggal_idx    on public.expenses (tanggal desc);

-- ----------------------------------------------------------- contributions
create table if not exists public.contributions (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects  (id) on delete cascade,
  employee_id uuid not null references public.employees (id) on delete cascade,
  persentase  numeric(5, 2) not null default 0 check (persentase between 0 and 100),
  unique (project_id, employee_id)
);

create index if not exists contributions_project_id_idx on public.contributions (project_id);

-- ------------------------------------------------------------ kpi_criteria
create table if not exists public.kpi_criteria (
  id        uuid primary key default gen_random_uuid(),
  nama      text    not null,
  deskripsi text    not null default '',
  tipe      text    not null check (tipe in ('hardskill', 'softskill')),
  skor_maks integer not null default 100,
  aktif     boolean not null default true,
  urutan    integer not null default 0
);

create index if not exists kpi_criteria_tipe_urutan_idx on public.kpi_criteria (tipe, urutan);

-- --------------------------------------------------------- kpi_assessments
-- `scores` menyimpan CriteriaScore[] sebagai jsonb (bukan FK) supaya
-- penilaian lama tetap utuh walau kriterianya dihapus di kemudian hari.
create table if not exists public.kpi_assessments (
  id             uuid primary key default gen_random_uuid(),
  employee_id    uuid not null references public.employees (id) on delete cascade,
  penilai_id     uuid          references public.employees (id) on delete set null,
  periode        text not null,
  project_id     uuid          references public.projects  (id) on delete set null,
  scores         jsonb not null default '[]'::jsonb,
  total_score    numeric(5, 2) not null default 0,
  rating         text not null default 'Need Improvement'
                      check (rating in ('Top Performer', 'Average', 'Need Improvement')),
  strength       text not null default '',
  weakness       text not null default '',
  recommendation text not null default '',
  created_at     timestamptz not null default now()
);

create index if not exists kpi_assessments_employee_id_idx on public.kpi_assessments (employee_id);
create index if not exists kpi_assessments_periode_idx     on public.kpi_assessments (periode);

-- --------------------------------------------------------------- audit_log
-- Sengaja TANPA foreign key: log harus tetap ada setelah entitasnya dihapus.
create table if not exists public.audit_log (
  id           uuid primary key default gen_random_uuid(),
  entitas      text not null check (entitas in ('Project', 'Employee', 'KpiAssessment',
                                                'ProjectPhase', 'KpiCriteria', 'Expense')),
  entitas_id   uuid not null,
  user_email   text not null default '',
  waktu        timestamptz not null default now(),
  field_diubah text not null,
  nilai_lama   text,
  nilai_baru   text
);

create index if not exists audit_log_entitas_idx on public.audit_log (entitas, entitas_id);
create index if not exists audit_log_waktu_idx   on public.audit_log (waktu desc);

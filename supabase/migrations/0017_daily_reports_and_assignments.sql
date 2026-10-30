-- =====================================================================
-- KPI Vista - Role Supervisor, penugasan project, & laporan harian
-- =====================================================================
-- 1. Role baru 'supervisor' (Supervisor/QC). Bukan editor: tidak bisa
--    mengubah data master (project, karyawan, KPI). Tugasnya menjadi
--    penanggung jawab laporan harian: konfirmasi / tolak + bonus point.
--    is_member() ikut diperluas. Supervisor tidak dinilai KPI (trigger
--    enforce_kpi_assessee_role tetap hanya menerima role employee).
-- 2. project_assignments: riwayat masuk/keluar karyawan per project
--    (mis. welder masuk hari ke-3, keluar hari ke-11 lalu pindah project).
--    projects.member_ids tetap = anggota yang sedang aktif (ditulis app).
--    Data lama di-backfill dari member_ids.
-- 3. daily_reports: laporan harian yang diisi karyawan SENDIRI per tahapan
--    project: pekerjaan hari ini, target, dan penanggung jawab (dipilih
--    karyawan dari Admin / HR-PM / Supervisor). Boleh beberapa laporan per
--    hari. Penanggung jawab mengonfirmasi / menolak + bonus point 0-30
--    (bonus = faktor kesulitan, mis. pekerjaan tersulit).
--    Aturan ditegakkan trigger guard_daily_report:
--    - Karyawan hanya boleh melapor untuk dirinya sendiri, untuk HARI INI
--      (WIB), di project tempat ia sedang ditugaskan, dan tahapan harus
--      milik project itu. Penanggung jawab harus Admin/HR-PM/Supervisor
--      dan bukan dirinya sendiri.
--    - Pemilik boleh mengubah isi selama belum dikonfirmasi; mengubah
--      laporan yang ditolak otomatis mengirimnya ulang (status Menunggu).
--    - Hanya penanggung jawab (atau Admin) yang boleh mengubah status,
--      bonus point, dan catatan penanggung jawab.
-- 4. RPC untuk karyawan & supervisor (keduanya tidak bisa membaca tabel
--    projects/project_phases/employees milik orang lain):
--    get_my_active_projects, get_my_report_phases, get_report_reviewers,
--    get_my_daily_reports, get_review_daily_reports.
-- =====================================================================

-- 1. Role supervisor ---------------------------------------------------------
alter table public.employees drop constraint if exists employees_role_check;
alter table public.employees
  add constraint employees_role_check
  check (role in ('employee', 'supervisor', 'manager', 'admin'));

create or replace function public.is_member()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(public.current_employee_role() in ('employee', 'supervisor', 'manager', 'admin'), false);
$$;

create or replace function public.is_reviewer()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(public.current_employee_role() in ('supervisor', 'manager', 'admin'), false);
$$;

-- Tanggal hari ini menurut jam kerja perusahaan (Batam, WIB).
create or replace function public.today_wib()
returns date
language sql
stable
set search_path = public
as $$
  select (now() at time zone 'Asia/Jakarta')::date;
$$;

-- 2. Penugasan project -------------------------------------------------------
create table if not exists public.project_assignments (
  id                   uuid primary key default gen_random_uuid(),
  project_id           uuid not null references public.projects (id) on delete cascade,
  employee_id          uuid not null references public.employees (id) on delete cascade,
  tanggal_masuk        date not null,
  tanggal_keluar       date,
  alasan_keluar        text check (alasan_keluar in ('Pindah project', 'Berhenti bekerja', 'Project selesai')),
  pindah_ke_project_id uuid references public.projects (id) on delete set null,
  created_at           timestamptz not null default now(),
  constraint project_assignments_tanggal_check
    check (tanggal_keluar is null or tanggal_keluar >= tanggal_masuk),
  constraint project_assignments_alasan_check
    check ((tanggal_keluar is null) = (alasan_keluar is null)),
  constraint project_assignments_pindah_check
    check (pindah_ke_project_id is null or alasan_keluar = 'Pindah project')
);

create unique index if not exists project_assignments_one_active
  on public.project_assignments (project_id, employee_id)
  where tanggal_keluar is null;
create index if not exists project_assignments_employee_idx
  on public.project_assignments (employee_id);

-- Backfill dari anggota tim yang sudah ada.
insert into public.project_assignments (project_id, employee_id, tanggal_masuk)
select p.id, m.employee_id, coalesce(p.tanggal_mulai, p.created_at::date)
from public.projects p
cross join lateral unnest(p.member_ids) as m(employee_id)
where exists (select 1 from public.employees e where e.id = m.employee_id)
  and not exists (
    select 1 from public.project_assignments a
    where a.project_id = p.id and a.employee_id = m.employee_id and a.tanggal_keluar is null
  );

alter table public.project_assignments enable row level security;

drop policy if exists project_assignments_read on public.project_assignments;
create policy project_assignments_read on public.project_assignments
  for select to authenticated
  using (public.is_editor() or employee_id = public.current_employee_id());

drop policy if exists project_assignments_write on public.project_assignments;
create policy project_assignments_write on public.project_assignments
  for all to authenticated
  using (public.is_editor()) with check (public.is_editor());

grant select, insert, update, delete on public.project_assignments to authenticated;

-- 3. Laporan harian ----------------------------------------------------------
create table if not exists public.daily_reports (
  id                  uuid primary key default gen_random_uuid(),
  project_id          uuid not null references public.projects (id) on delete cascade,
  phase_id            uuid references public.project_phases (id) on delete set null,
  employee_id         uuid not null references public.employees (id) on delete cascade,
  tanggal             date not null default public.today_wib(),
  pekerjaan           text not null check (char_length(btrim(pekerjaan)) between 1 and 1000),
  target              text not null check (char_length(btrim(target)) between 1 and 200),
  penanggung_jawab_id uuid references public.employees (id) on delete set null,
  status              text not null default 'Menunggu'
                        check (status in ('Menunggu', 'Dikonfirmasi', 'Ditolak')),
  bonus_point         integer not null default 0 check (bonus_point between 0 and 30),
  catatan_pj          text not null default '' check (char_length(catatan_pj) <= 500),
  dikonfirmasi_pada   timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists daily_reports_project_tanggal_idx
  on public.daily_reports (project_id, tanggal desc);
create index if not exists daily_reports_employee_tanggal_idx
  on public.daily_reports (employee_id, tanggal desc);
create index if not exists daily_reports_pj_status_idx
  on public.daily_reports (penanggung_jawab_id, status, tanggal desc);

create or replace function public.guard_daily_report()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me       uuid    := public.current_employee_id();
  v_admin    boolean := public.is_admin();
  v_is_owner boolean;
  v_is_pj    boolean;
begin
  -- Service role / SQL editor (tanpa sesi login) tidak dibatasi.
  if coalesce(auth.role(), '') not in ('authenticated', 'anon') then
    return coalesce(new, old);
  end if;
  -- Aksi foreign key (hapus project/karyawan -> CASCADE, hapus tahapan ->
  -- SET NULL) berjalan sebagai trigger bertingkat; izinkan.
  if pg_trigger_depth() > 1 then
    return coalesce(new, old);
  end if;

  if tg_op = 'DELETE' then
    if v_admin then
      return old;
    end if;
    if old.employee_id is distinct from v_me then
      raise exception 'Hanya pemilik laporan yang boleh menghapusnya';
    end if;
    if old.status = 'Dikonfirmasi' then
      raise exception 'Laporan yang sudah dikonfirmasi tidak bisa dihapus';
    end if;
    return old;
  end if;

  if tg_op = 'INSERT' then
    if v_me is null or new.employee_id is distinct from v_me then
      raise exception 'Laporan harian hanya bisa diisi oleh karyawan itu sendiri';
    end if;
    new.tanggal := public.today_wib();
    new.status := 'Menunggu';
    new.bonus_point := 0;
    new.catatan_pj := '';
    new.dikonfirmasi_pada := null;
    new.created_at := now();
  else
    v_is_owner := old.employee_id = v_me;
    v_is_pj := old.penanggung_jawab_id = v_me;

    if new.id is distinct from old.id
       or new.employee_id is distinct from old.employee_id
       or new.project_id is distinct from old.project_id
       or new.tanggal is distinct from old.tanggal
       or new.created_at is distinct from old.created_at then
      raise exception 'Karyawan, project, dan tanggal laporan tidak bisa diubah';
    end if;

    -- Perubahan isi laporan (oleh pemilik).
    if new.pekerjaan is distinct from old.pekerjaan
       or new.target is distinct from old.target
       or new.phase_id is distinct from old.phase_id
       or new.penanggung_jawab_id is distinct from old.penanggung_jawab_id then
      if not v_is_owner then
        raise exception 'Isi laporan hanya bisa diubah oleh pemiliknya';
      end if;
      if old.status = 'Dikonfirmasi' then
        raise exception 'Laporan yang sudah dikonfirmasi tidak bisa diubah';
      end if;
      -- Laporan ditolak lalu diperbaiki = dikirim ulang.
      new.status := 'Menunggu';
      new.bonus_point := 0;
      new.dikonfirmasi_pada := null;
    elsif new.status is distinct from old.status
       or new.bonus_point is distinct from old.bonus_point
       or new.catatan_pj is distinct from old.catatan_pj then
      -- Keputusan penanggung jawab.
      if not (v_is_pj or v_admin) then
        raise exception 'Hanya penanggung jawab laporan yang boleh mengonfirmasi atau menolak';
      end if;
      if new.status = 'Menunggu' then
        new.bonus_point := 0;
        new.dikonfirmasi_pada := null;
      else
        if new.status = 'Ditolak' then
          new.bonus_point := 0;
        end if;
        new.dikonfirmasi_pada := now();
      end if;
    end if;
    new.updated_at := now();

    -- Keputusan PJ saja: tidak perlu validasi ulang isi laporan.
    if new.pekerjaan is not distinct from old.pekerjaan
       and new.target is not distinct from old.target
       and new.phase_id is not distinct from old.phase_id
       and new.penanggung_jawab_id is not distinct from old.penanggung_jawab_id then
      return new;
    end if;
  end if;

  -- Validasi bersama INSERT & perubahan isi.
  if not exists (
    select 1 from public.project_assignments a
    where a.project_id = new.project_id
      and a.employee_id = new.employee_id
      and a.tanggal_masuk <= new.tanggal
      and (a.tanggal_keluar is null or a.tanggal_keluar >= new.tanggal)
  ) then
    raise exception 'Anda tidak sedang ditugaskan di project ini pada tanggal laporan';
  end if;

  if new.phase_id is null and tg_op = 'INSERT' then
    raise exception 'Pilih tahapan project';
  end if;
  if new.phase_id is not null and (tg_op = 'INSERT' or new.phase_id is distinct from old.phase_id) and not exists (
    select 1 from public.project_phases ph
    where ph.id = new.phase_id and ph.project_id = new.project_id
  ) then
    raise exception 'Tahapan tidak termasuk dalam project ini';
  end if;

  if tg_op = 'INSERT' or new.penanggung_jawab_id is distinct from old.penanggung_jawab_id then
    if new.penanggung_jawab_id is null then
      raise exception 'Pilih penanggung jawab laporan';
    end if;
    if new.penanggung_jawab_id = new.employee_id then
      raise exception 'Penanggung jawab tidak boleh diri sendiri';
    end if;
    if not exists (
      select 1 from public.employees e
      where e.id = new.penanggung_jawab_id and e.role in ('supervisor', 'manager', 'admin')
    ) then
      raise exception 'Penanggung jawab harus Admin, HR/PM, atau Supervisor';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists daily_reports_guard on public.daily_reports;
create trigger daily_reports_guard
  before insert or update or delete on public.daily_reports
  for each row execute function public.guard_daily_report();

alter table public.daily_reports enable row level security;

drop policy if exists daily_reports_read on public.daily_reports;
create policy daily_reports_read on public.daily_reports
  for select to authenticated
  using (
    public.is_editor()
    or employee_id = public.current_employee_id()
    or penanggung_jawab_id = public.current_employee_id()
  );

drop policy if exists daily_reports_insert on public.daily_reports;
create policy daily_reports_insert on public.daily_reports
  for insert to authenticated
  with check (public.is_member() and employee_id = public.current_employee_id());

drop policy if exists daily_reports_update on public.daily_reports;
create policy daily_reports_update on public.daily_reports
  for update to authenticated
  using (
    public.is_admin()
    or employee_id = public.current_employee_id()
    or penanggung_jawab_id = public.current_employee_id()
  )
  with check (
    public.is_admin()
    or employee_id = public.current_employee_id()
    or penanggung_jawab_id = public.current_employee_id()
  );

drop policy if exists daily_reports_delete on public.daily_reports;
create policy daily_reports_delete on public.daily_reports
  for delete to authenticated
  using (public.is_admin() or employee_id = public.current_employee_id());

grant select, insert, update, delete on public.daily_reports to authenticated;

-- 4. RPC -------------------------------------------------------------------
-- Project tempat pemanggil sedang ditugaskan hari ini.
create or replace function public.get_my_active_projects()
returns table (project_id uuid, nama text, status text, tanggal_masuk date)
language sql
security definer
stable
set search_path = public
as $$
  select p.id, p.nama, p.status, a.tanggal_masuk
  from public.project_assignments a
  join public.projects p on p.id = a.project_id
  where a.employee_id = public.current_employee_id()
    and a.tanggal_masuk <= public.today_wib()
    and (a.tanggal_keluar is null or a.tanggal_keluar >= public.today_wib())
  order by p.nama;
$$;

-- Tahapan dari project yang pernah/sedang ditugaskan ke pemanggil.
create or replace function public.get_my_report_phases()
returns table (id uuid, project_id uuid, nama text, status text)
language sql
security definer
stable
set search_path = public
as $$
  select ph.id, ph.project_id, ph.nama, ph.status
  from public.project_phases ph
  where ph.project_id in (
    select a.project_id from public.project_assignments a
    where a.employee_id = public.current_employee_id()
  )
  order by ph.nama;
$$;

-- Daftar yang bisa dipilih sebagai penanggung jawab.
create or replace function public.get_report_reviewers()
returns table (id uuid, nama text, role text, posisi text)
language sql
security definer
stable
set search_path = public
as $$
  select e.id, e.nama, e.role, e.posisi
  from public.employees e
  where public.is_member()
    and e.role in ('supervisor', 'manager', 'admin')
  order by e.nama;
$$;

-- Laporan milik pemanggil, lengkap dengan nama project/tahapan/penanggung jawab.
create or replace function public.get_my_daily_reports(p_from date, p_to date)
returns table (
  id uuid, project_id uuid, project_nama text, phase_id uuid, phase_nama text,
  employee_id uuid, employee_nama text, tanggal date, pekerjaan text, target text,
  penanggung_jawab_id uuid, penanggung_jawab_nama text, status text,
  bonus_point integer, catatan_pj text, dikonfirmasi_pada timestamptz, created_at timestamptz
)
language sql
security definer
stable
set search_path = public
as $$
  select r.id, r.project_id, p.nama, r.phase_id, ph.nama,
         r.employee_id, e.nama, r.tanggal, r.pekerjaan, r.target,
         r.penanggung_jawab_id, pj.nama, r.status,
         r.bonus_point, r.catatan_pj, r.dikonfirmasi_pada, r.created_at
  from public.daily_reports r
  join public.projects p on p.id = r.project_id
  join public.employees e on e.id = r.employee_id
  left join public.project_phases ph on ph.id = r.phase_id
  left join public.employees pj on pj.id = r.penanggung_jawab_id
  where r.employee_id = public.current_employee_id()
    and r.tanggal between p_from and p_to
  order by r.tanggal desc, r.created_at desc;
$$;

-- Laporan yang menunjuk pemanggil sebagai penanggung jawab
-- (Admin: semua laporan, supaya bisa mengambil alih bila PJ berhalangan).
create or replace function public.get_review_daily_reports(p_from date, p_to date, p_all boolean default false)
returns table (
  id uuid, project_id uuid, project_nama text, phase_id uuid, phase_nama text,
  employee_id uuid, employee_nama text, tanggal date, pekerjaan text, target text,
  penanggung_jawab_id uuid, penanggung_jawab_nama text, status text,
  bonus_point integer, catatan_pj text, dikonfirmasi_pada timestamptz, created_at timestamptz
)
language sql
security definer
stable
set search_path = public
as $$
  select r.id, r.project_id, p.nama, r.phase_id, ph.nama,
         r.employee_id, e.nama, r.tanggal, r.pekerjaan, r.target,
         r.penanggung_jawab_id, pj.nama, r.status,
         r.bonus_point, r.catatan_pj, r.dikonfirmasi_pada, r.created_at
  from public.daily_reports r
  join public.projects p on p.id = r.project_id
  join public.employees e on e.id = r.employee_id
  left join public.project_phases ph on ph.id = r.phase_id
  left join public.employees pj on pj.id = r.penanggung_jawab_id
  where public.is_reviewer()
    and (r.penanggung_jawab_id = public.current_employee_id() or (p_all and public.is_admin()))
    and r.tanggal between p_from and p_to
  order by r.tanggal desc, e.nama, r.created_at;
$$;

-- Hardening (pola 0015) ----------------------------------------------------
revoke execute on function
  public.is_reviewer(),
  public.today_wib(),
  public.get_my_active_projects(),
  public.get_my_report_phases(),
  public.get_report_reviewers(),
  public.get_my_daily_reports(date, date),
  public.get_review_daily_reports(date, date, boolean)
from public, anon;

grant execute on function
  public.is_reviewer(),
  public.today_wib(),
  public.get_my_active_projects(),
  public.get_my_report_phases(),
  public.get_report_reviewers(),
  public.get_my_daily_reports(date, date),
  public.get_review_daily_reports(date, date, boolean)
to authenticated;

revoke execute on function public.guard_daily_report() from public, anon, authenticated;

-- =====================================================================
-- KPI Promax - Nilai berjenjang: Laporan harian -> Tahapan -> Project
-- =====================================================================
-- - daily_reports.nilai (0-100): diisi penanggung jawab saat mengonfirmasi
--   (wajib). Ditolak / Menunggu / laporan dikirim ulang -> nilai dikosongkan.
--   Bonus point tetap terpisah dan tidak ikut rata-rata.
-- - project_phases.nilai = rata-rata nilai laporan TERKONFIRMASI di tahapan
--   itu; project_phases.jumlah_laporan_dinilai = jumlah laporannya. Dihitung
--   trigger database (tidak bisa diubah dari app).
-- - Nilai project = rata-rata biasa nilai tahapan yang sudah bernilai;
--   dihitung di app (src/lib/scoring.ts) dari kolom tahapan di atas.
-- - Kolom lama projects.quality_score / team_performance / issue_handling /
--   completion_rate dibiarkan (tidak dihapus) tetapi tidak dipakai app lagi.
-- KPI karyawan (kpi_assessments) TIDAK terpengaruh.
-- =====================================================================

-- 1. Kolom ---------------------------------------------------------------
alter table public.daily_reports
  add column if not exists nilai smallint check (nilai between 0 and 100);

alter table public.daily_reports drop constraint if exists daily_reports_nilai_status_check;
alter table public.daily_reports
  add constraint daily_reports_nilai_status_check
  check ((status = 'Dikonfirmasi') = (nilai is not null)) not valid;

alter table public.project_phases
  add column if not exists nilai numeric(5,1),
  add column if not exists jumlah_laporan_dinilai integer not null default 0;

-- 2. Guard laporan harian (versi 0017 + aturan nilai) ----------------------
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
    new.nilai := null;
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
      new.nilai := null;
      new.dikonfirmasi_pada := null;
    elsif new.status is distinct from old.status
       or new.bonus_point is distinct from old.bonus_point
       or new.nilai is distinct from old.nilai
       or new.catatan_pj is distinct from old.catatan_pj then
      -- Keputusan penanggung jawab.
      if not (v_is_pj or v_admin) then
        raise exception 'Hanya penanggung jawab laporan yang boleh mengonfirmasi atau menolak';
      end if;
      if new.status = 'Menunggu' then
        new.bonus_point := 0;
        new.nilai := null;
        new.dikonfirmasi_pada := null;
      else
        if new.status = 'Ditolak' then
          new.bonus_point := 0;
          new.nilai := null;
        elsif new.nilai is null then
          raise exception 'Isi nilai laporan (0-100) sebelum mengonfirmasi';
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


-- 3. Hitung ulang nilai tahapan --------------------------------------------
create or replace function public.recalc_phase_score(p_phase_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.project_phases ph
  set nilai = s.rata, jumlah_laporan_dinilai = s.jumlah
  from (
    select round(avg(r.nilai)::numeric, 1) as rata, count(r.nilai)::int as jumlah
    from public.daily_reports r
    where r.phase_id = p_phase_id and r.status = 'Dikonfirmasi' and r.nilai is not null
  ) s
  where ph.id = p_phase_id
    and (ph.nilai is distinct from s.rata or ph.jumlah_laporan_dinilai is distinct from s.jumlah);
$$;

create or replace function public.daily_reports_phase_score()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op in ('UPDATE', 'DELETE') and old.phase_id is not null then
    perform public.recalc_phase_score(old.phase_id);
  end if;
  if tg_op in ('INSERT', 'UPDATE') and new.phase_id is not null
     and (tg_op = 'INSERT' or new.phase_id is distinct from old.phase_id
          or new.nilai is distinct from old.nilai or new.status is distinct from old.status) then
    perform public.recalc_phase_score(new.phase_id);
  end if;
  return null;
end;
$$;

drop trigger if exists daily_reports_phase_score on public.daily_reports;
create trigger daily_reports_phase_score
  after insert or update or delete on public.daily_reports
  for each row execute function public.daily_reports_phase_score();

-- 4. Kunci kolom nilai tahapan dari tulisan app ----------------------------
-- Hanya trigger di atas (bertingkat) atau proses tanpa sesi login yang boleh
-- mengubahnya; edit tahapan dari app selalu mempertahankan nilai lama.
create or replace function public.guard_phase_score()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') not in ('authenticated', 'anon') or pg_trigger_depth() > 1 then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.nilai := null;
    new.jumlah_laporan_dinilai := 0;
  else
    new.nilai := old.nilai;
    new.jumlah_laporan_dinilai := old.jumlah_laporan_dinilai;
  end if;
  return new;
end;
$$;

drop trigger if exists project_phases_guard_score on public.project_phases;
create trigger project_phases_guard_score
  before insert or update on public.project_phases
  for each row execute function public.guard_phase_score();

-- 5. RPC laporan: ikut mengembalikan nilai ---------------------------------
drop function if exists public.get_my_daily_reports(date, date);
create function public.get_my_daily_reports(p_from date, p_to date)
returns table (
  id uuid, project_id uuid, project_nama text, phase_id uuid, phase_nama text,
  employee_id uuid, employee_nama text, tanggal date, pekerjaan text, target text,
  penanggung_jawab_id uuid, penanggung_jawab_nama text, status text,
  bonus_point integer, nilai smallint, catatan_pj text, dikonfirmasi_pada timestamptz, created_at timestamptz
)
language sql
security definer
stable
set search_path = public
as $$
  select r.id, r.project_id, p.nama, r.phase_id, ph.nama,
         r.employee_id, e.nama, r.tanggal, r.pekerjaan, r.target,
         r.penanggung_jawab_id, pj.nama, r.status,
         r.bonus_point, r.nilai, r.catatan_pj, r.dikonfirmasi_pada, r.created_at
  from public.daily_reports r
  join public.projects p on p.id = r.project_id
  join public.employees e on e.id = r.employee_id
  left join public.project_phases ph on ph.id = r.phase_id
  left join public.employees pj on pj.id = r.penanggung_jawab_id
  where r.employee_id = public.current_employee_id()
    and r.tanggal between p_from and p_to
  order by r.tanggal desc, r.created_at desc;
$$;

drop function if exists public.get_review_daily_reports(date, date, boolean);
create function public.get_review_daily_reports(p_from date, p_to date, p_all boolean default false)
returns table (
  id uuid, project_id uuid, project_nama text, phase_id uuid, phase_nama text,
  employee_id uuid, employee_nama text, tanggal date, pekerjaan text, target text,
  penanggung_jawab_id uuid, penanggung_jawab_nama text, status text,
  bonus_point integer, nilai smallint, catatan_pj text, dikonfirmasi_pada timestamptz, created_at timestamptz
)
language sql
security definer
stable
set search_path = public
as $$
  select r.id, r.project_id, p.nama, r.phase_id, ph.nama,
         r.employee_id, e.nama, r.tanggal, r.pekerjaan, r.target,
         r.penanggung_jawab_id, pj.nama, r.status,
         r.bonus_point, r.nilai, r.catatan_pj, r.dikonfirmasi_pada, r.created_at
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

-- 6. Hardening (pola 0015/0017) ---------------------------------------------
revoke execute on function
  public.get_my_daily_reports(date, date),
  public.get_review_daily_reports(date, date, boolean),
  public.recalc_phase_score(uuid),
  public.daily_reports_phase_score(),
  public.guard_phase_score()
from public, anon;

revoke execute on function public.recalc_phase_score(uuid) from authenticated;

grant execute on function
  public.get_my_daily_reports(date, date),
  public.get_review_daily_reports(date, date, boolean)
to authenticated;

-- 7. Isi awal nilai tahapan dari laporan yang sudah ada --------------------
select public.recalc_phase_score(id) from public.project_phases;

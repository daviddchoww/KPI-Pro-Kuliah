-- =====================================================================
-- KPI Pro - Pembatasan akses per role + halaman Profil
-- =====================================================================
-- 1. Karyawan (role employee) tidak lagi boleh membaca data project & KPI
--    perusahaan. Policy BACA projects, project_phases, man_hours,
--    contributions, kpi_criteria: is_member() -> is_editor().
--    kpi_assessments_read TIDAK berubah (editor, atau penilaian milik sendiri).
-- 2. employees_read: is_member() -> is_editor(); selain editor hanya baris
--    miliknya sendiri (auth_user_id = auth.uid()).
-- 3. get_kpi_ranking(): hanya mengembalikan baris untuk editor, dan hanya
--    karyawan ber-role employee. Karyawan mendapat daftar kosong.
-- 4. Admin & HR/PM tidak dinilai KPI: trigger menolak INSERT / ganti
--    employee_id di kpi_assessments bila targetnya bukan role employee.
-- 5. Profil: kolom baru employees.telepon & employees.foto_path. Tabel
--    employees tetap hanya bisa ditulis editor (policy lama); user biasa
--    mengubah datanya sendiri lewat RPC update_my_phone / set_my_photo
--    yang hanya menyentuh dua kolom itu di baris miliknya. foto_path tidak
--    bisa diubah orang lain (trigger), supaya editor tidak bisa menunjuk
--    foto seseorang ke file lain.
-- 6. Storage bucket privat "avatars". Path file: <employee_id>/<nama file>.
--    Baca: pemilik + editor. Tulis/ubah/hapus: hanya pemilik foldernya.
-- 7. Karyawan tidak bisa membaca kpi_criteria & baris employees lain, jadi
--    rincian penilaiannya butuh nama kriteria & nama penilai. Dua RPC di
--    bawah hanya mengembalikan kriteria / penilai yang muncul di penilaian
--    milik pemanggil sendiri.
-- =====================================================================

-- 1 & 2. Policy baca -------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'projects', 'project_phases', 'man_hours', 'contributions', 'kpi_criteria'
  ]
  loop
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (public.is_editor())',
      t || '_read', t
    );
  end loop;
end
$$;

drop policy if exists employees_read on public.employees;
create policy employees_read on public.employees
  for select to authenticated
  using (public.is_editor() or auth_user_id = auth.uid());

-- 3. Ranking hanya untuk editor & hanya role employee ----------------------
create or replace function public.get_kpi_ranking()
returns table (assessment_id uuid, employee_id uuid, periode text, rating text, total_score numeric)
language sql
security definer
stable
set search_path = public
as $$
  select a.id, a.employee_id, a.periode, a.rating, a.total_score
  from public.kpi_assessments a
  join public.employees e on e.id = a.employee_id
  where public.is_editor() and e.role = 'employee'
  order by a.total_score desc;
$$;

-- 4. Yang dinilai KPI hanya role employee -----------------------------------
create or replace function public.enforce_kpi_assessee_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and new.employee_id is not distinct from old.employee_id then
    return new;
  end if;
  if not exists (
    select 1 from public.employees where id = new.employee_id and role = 'employee'
  ) then
    raise exception 'Hanya karyawan ber-role Karyawan yang bisa dinilai KPI (Admin & HR/PM tidak dinilai)';
  end if;
  return new;
end;
$$;

drop trigger if exists kpi_assessments_assessee_role on public.kpi_assessments;
create trigger kpi_assessments_assessee_role
  before insert or update of employee_id on public.kpi_assessments
  for each row execute function public.enforce_kpi_assessee_role();

-- 5. Kolom profil ----------------------------------------------------------
alter table public.employees add column if not exists telepon text;
alter table public.employees add column if not exists foto_path text;

alter table public.employees drop constraint if exists employees_telepon_check;
alter table public.employees add constraint employees_telepon_check
  check (telepon is null or telepon ~ '^\+?[0-9][0-9 ()-]{5,19}$');

-- SELECT employees per-kolom sejak 0008: kolom baru wajib di-grant manual.
grant select (telepon, foto_path) on public.employees to authenticated;

create or replace function public.guard_employee_photo()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') not in ('authenticated', 'anon') then
    return new;
  end if;
  if new.foto_path is distinct from old.foto_path
     and new.id is distinct from public.current_employee_id() then
    raise exception 'Foto profil hanya bisa diganti oleh pemilik akun';
  end if;
  return new;
end;
$$;

drop trigger if exists employees_guard_photo on public.employees;
create trigger employees_guard_photo
  before update of foto_path on public.employees
  for each row execute function public.guard_employee_photo();

create or replace function public.update_my_phone(p_telepon text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid := public.current_employee_id();
begin
  if v_id is null then
    raise exception 'Akun Anda belum ditautkan ke data karyawan';
  end if;
  update public.employees set telepon = nullif(btrim(p_telepon), '') where id = v_id;
end;
$$;

create or replace function public.set_my_photo(p_path text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid := public.current_employee_id();
begin
  if v_id is null then
    raise exception 'Akun Anda belum ditautkan ke data karyawan';
  end if;
  if p_path is not null and split_part(p_path, '/', 1) <> v_id::text then
    raise exception 'Path foto harus berada di folder milik Anda sendiri';
  end if;
  update public.employees set foto_path = p_path where id = v_id;
end;
$$;

-- 6. Storage foto profil ---------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists avatars_read on storage.objects;
create policy avatars_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'avatars'
    and ((storage.foldername(name))[1] = public.current_employee_id()::text or public.is_editor())
  );

drop policy if exists avatars_insert on storage.objects;
create policy avatars_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = public.current_employee_id()::text
  );

drop policy if exists avatars_update on storage.objects;
create policy avatars_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = public.current_employee_id()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = public.current_employee_id()::text
  );

drop policy if exists avatars_delete on storage.objects;
create policy avatars_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = public.current_employee_id()::text
  );

-- 7. Data pendukung "Riwayat KPI Saya" -------------------------------------
create or replace function public.get_my_assessment_criteria()
returns table (id uuid, nama text, tipe text, aktif boolean, urutan integer)
language sql
security definer
stable
set search_path = public
as $$
  select c.id, c.nama, c.tipe, c.aktif, c.urutan
  from public.kpi_criteria c
  where exists (
    select 1
    from public.kpi_assessments a
    cross join lateral jsonb_array_elements(a.scores) s
    where a.employee_id = public.current_employee_id()
      and s->>'criteriaId' = c.id::text
  );
$$;

create or replace function public.get_my_assessors()
returns table (id uuid, nama text)
language sql
security definer
stable
set search_path = public
as $$
  select e.id, e.nama
  from public.employees e
  where e.id in (
    select a.penilai_id from public.kpi_assessments a
    where a.employee_id = public.current_employee_id()
  );
$$;

-- Hardening (pola 0015) ----------------------------------------------------
revoke execute on function
  public.update_my_phone(text),
  public.set_my_photo(text),
  public.get_my_assessment_criteria(),
  public.get_my_assessors()
from public, anon;

grant execute on function
  public.update_my_phone(text),
  public.set_my_photo(text),
  public.get_my_assessment_criteria(),
  public.get_my_assessors()
to authenticated;

revoke execute on function
  public.enforce_kpi_assessee_role(),
  public.guard_employee_photo()
from public, anon, authenticated;

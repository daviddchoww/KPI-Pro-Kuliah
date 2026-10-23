-- =====================================================================
-- KPI Pro - Akun hasil Sign Up wajib disetujui Admin dulu
-- =====================================================================
-- Sebelumnya: siapa pun yang sign up (termasuk orang luar) otomatis jadi
-- Karyawan dan bisa membaca seluruh data KPI.
--
-- Sekarang:
-- - Email yang BELUM ada di employees -> baris baru dengan role 'pending'
--   (Menunggu Persetujuan). Email yang sudah didaftarkan Admin/HR tetap
--   langsung tertaut & mewarisi role-nya (tidak berubah dari 0004).
-- - SELECT seluruh tabel cuma untuk anggota aktif (is_member()). Akun
--   'pending' / tanpa baris employees hanya bisa membaca baris dirinya
--   sendiri di employees (supaya app bisa menampilkan layar "menunggu").
-- - Menyetujui = Admin mengubah role 'pending' -> employee/manager/admin
--   (perubahan role memang sudah khusus Admin, lihat trigger di 0004).
--   Menolak = Admin menghapus baris employees-nya.
-- =====================================================================

alter table public.employees drop constraint if exists employees_role_check;
alter table public.employees
  add constraint employees_role_check check (role in ('pending', 'employee', 'manager', 'admin'));

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.employees
  set auth_user_id = new.id
  where lower(email) = lower(new.email) and auth_user_id is null;

  if not found then
    insert into public.employees (nama, email, role, tanggal_bergabung, auth_user_id)
    values (
      coalesce(new.raw_user_meta_data ->> 'nama', new.email),
      new.email,
      'pending',
      current_date,
      new.id
    );
  end if;

  return new;
end;
$$;

create or replace function public.is_member()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(public.current_employee_role() in ('employee', 'manager', 'admin'), false);
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'projects', 'project_phases', 'contributions',
    'kpi_criteria', 'kpi_assessments', 'audit_log', 'man_hours'
  ]
  loop
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (public.is_member())',
      t || '_read', t
    );
  end loop;
end
$$;

drop policy if exists employees_read on public.employees;
create policy employees_read on public.employees
  for select to authenticated
  using (public.is_member() or auth_user_id = auth.uid());

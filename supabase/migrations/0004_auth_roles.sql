-- =====================================================================
-- KPI Pro - Login sungguhan (Supabase Auth) & role Admin
-- =====================================================================
-- Menautkan employees <-> auth.users, menambah role 'admin', dan
-- menyiapkan helper function untuk RLS berbasis role (dipakai di
-- 0006_rls_role_based.sql).
-- =====================================================================

alter table public.employees
  add column if not exists auth_user_id uuid unique references auth.users (id) on delete set null;

alter table public.employees drop constraint if exists employees_role_check;
alter table public.employees
  add constraint employees_role_check check (role in ('employee', 'manager', 'admin'));

-- ---------------------------------------------------------------------
-- Auto-link / auto-create employee saat ada akun baru mendaftar (Sign Up).
-- - Kalau email-nya sudah ada di employees & belum ditautkan -> tautkan,
--   otomatis mewarisi role lama (dipakai karyawan/manager seed yang
--   sign up pakai email kerja mereka).
-- - Kalau tidak ada -> buat baris employees baru dengan role 'employee'
--   (default paling aman; Admin bisa naikkan role-nya lewat halaman Karyawan).
-- ---------------------------------------------------------------------
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.employees
  set auth_user_id = new.id
  where email = new.email and auth_user_id is null;

  if not found then
    insert into public.employees (nama, email, role, tanggal_bergabung, auth_user_id)
    values (
      coalesce(new.raw_user_meta_data ->> 'nama', new.email),
      new.email,
      'employee',
      current_date,
      new.id
    );
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- ---------------------------------------------------------------------
-- Helper untuk RLS: role user yang sedang login (lewat auth.uid()).
-- security definer supaya query-nya tidak tersandung RLS employees itu
-- sendiri (walau SELECT employees memang sudah terbuka untuk authenticated).
-- ---------------------------------------------------------------------
create or replace function public.current_employee_role()
returns text
language sql
security definer
stable
set search_path = public
as $$
  select role from public.employees where auth_user_id = auth.uid();
$$;

create or replace function public.is_editor()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(public.current_employee_role() in ('admin', 'manager'), false);
$$;

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(public.current_employee_role() = 'admin', false);
$$;

-- ---------------------------------------------------------------------
-- Penjaga khusus tabel employees (RLS biasa tidak bisa membedakan "ubah
-- kolom lain" vs "ubah kolom role" pada baris yang sama):
-- - DELETE      : cuma Admin.
-- - INSERT      : siapa pun is_editor() boleh bikin karyawan baru, TAPI
--                 cuma Admin yang boleh langsung memberi role 'admin'
--                 (mencegah HR/PM menaikkan diri sendiri/orang lain jadi
--                 Admin lewat form Tambah Karyawan).
-- - UPDATE      : mengubah kolom role (termasuk ke/dari 'admin') cuma
--                 boleh Admin. Kolom lain tetap bisa diubah is_editor().
-- ---------------------------------------------------------------------
create or replace function public.enforce_employee_role_and_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    if not public.is_admin() then
      raise exception 'Hanya Admin yang boleh menghapus karyawan';
    end if;
    return old;
  end if;

  if tg_op = 'INSERT' then
    if new.role = 'admin' and not public.is_admin() then
      raise exception 'Hanya Admin yang boleh membuat akun dengan role Admin';
    end if;
    return new;
  end if;

  -- UPDATE
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Hanya Admin yang boleh mengubah role karyawan';
  end if;
  return new;
end;
$$;

drop trigger if exists employees_guard_role_delete on public.employees;
create trigger employees_guard_role_delete
  before insert or update or delete on public.employees
  for each row execute function public.enforce_employee_role_and_delete();

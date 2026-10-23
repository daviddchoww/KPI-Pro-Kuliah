-- =====================================================================
-- KPI Pro - Pendaftaran akun tidak lagi bisa mengambil alih karyawan
-- =====================================================================
-- Masalah (0004/0009): handle_new_auth_user() langsung menautkan akun baru
-- ke baris employees yang emailnya sama. Siapa pun yang tahu email karyawan
-- yang belum punya akun (budi@, siti@, ...) bisa mendaftar dan langsung
-- mewarisi role-nya.
--
-- Sekarang:
-- - Akun baru SELALU masuk ke tabel signup_requests (tidak ada baris
--   employees sama sekali -> is_member() false -> tidak bisa membaca data).
-- - Kalau emailnya cocok dengan karyawan yang belum punya akun, kecocokan
--   itu hanya dicatat sebagai "klaim" (matched_employee_id). Admin yang
--   memutuskan lewat RPC approve_signup / reject_signup:
--     * tautkan ke karyawan tertentu (yang cocok atau pilihan lain),
--     * setujui sebagai karyawan baru,
--     * tolak.
-- - Role 'pending' di employees (0009) tidak dipakai lagi.
-- =====================================================================

create table if not exists public.signup_requests (
  id                  uuid        primary key default gen_random_uuid(),
  auth_user_id        uuid        not null unique references auth.users (id) on delete cascade,
  email               text        not null,
  nama                text        not null,
  matched_employee_id uuid        references public.employees (id) on delete set null,
  created_at          timestamptz not null default now()
);

alter table public.signup_requests enable row level security;

-- Policy: hanya Admin yang boleh MELIHAT antrean. Tidak ada policy tulis:
-- perubahan cuma lewat fungsi approve_signup/reject_signup (security definer).
drop policy if exists signup_requests_admin_read on public.signup_requests;
create policy signup_requests_admin_read on public.signup_requests
  for select to authenticated using (public.is_admin());

revoke all on public.signup_requests from anon;
revoke insert, update, delete on public.signup_requests from authenticated;
grant select on public.signup_requests to authenticated;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_match uuid;
begin
  select id into v_match
  from public.employees
  where lower(email) = lower(new.email) and auth_user_id is null
  limit 1;

  insert into public.signup_requests (auth_user_id, email, nama, matched_employee_id)
  values (
    new.id,
    new.email,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'nama'), ''), new.email),
    v_match
  );

  return new;
end;
$$;

-- Role 'pending' sudah digantikan signup_requests. Gagal di sini (ada baris
-- pending tersisa) lebih baik daripada diam-diam membiarkannya.
alter table public.employees drop constraint if exists employees_role_check;
alter table public.employees
  add constraint employees_role_check check (role in ('employee', 'manager', 'admin'));

-- Status akses akun yang sedang login, untuk layar "menunggu persetujuan":
-- role-nya kalau sudah anggota, 'pending' kalau masih di antrean, null kalau
-- tidak terdaftar/ditolak.
create or replace function public.my_access_status()
returns text
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(
    public.current_employee_role(),
    case when exists (select 1 from public.signup_requests where auth_user_id = auth.uid())
      then 'pending' end
  );
$$;

create or replace function public.approve_signup(p_request_id uuid, p_link_employee_id uuid default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.signup_requests;
  v_employee_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Hanya Admin yang boleh menyetujui pendaftaran';
  end if;

  select * into r from public.signup_requests where id = p_request_id for update;
  if not found then
    raise exception 'Permintaan pendaftaran tidak ditemukan (mungkin sudah diproses)';
  end if;

  if p_link_employee_id is not null then
    update public.employees
    set auth_user_id = r.auth_user_id
    where id = p_link_employee_id and auth_user_id is null
    returning id into v_employee_id;

    if v_employee_id is null then
      raise exception 'Karyawan tujuan tidak ditemukan atau sudah punya akun login';
    end if;
  else
    if exists (select 1 from public.employees where lower(email) = lower(r.email)) then
      raise exception 'Email % sudah dipakai karyawan lain. Pilih "Tautkan" ke karyawan tersebut.', r.email;
    end if;

    insert into public.employees (nama, email, role, tanggal_bergabung, auth_user_id)
    values (r.nama, r.email, 'employee', current_date, r.auth_user_id)
    returning id into v_employee_id;
  end if;

  delete from public.signup_requests where id = r.id;
  return v_employee_id;
end;
$$;

-- Mengembalikan auth_user_id supaya app bisa ikut menghapus akun Auth-nya
-- lewat Edge Function delete-auth-user.
create or replace function public.reject_signup(p_request_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_auth_user_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Hanya Admin yang boleh menolak pendaftaran';
  end if;

  delete from public.signup_requests where id = p_request_id
  returning auth_user_id into v_auth_user_id;

  if v_auth_user_id is null then
    raise exception 'Permintaan pendaftaran tidak ditemukan (mungkin sudah diproses)';
  end if;
  return v_auth_user_id;
end;
$$;

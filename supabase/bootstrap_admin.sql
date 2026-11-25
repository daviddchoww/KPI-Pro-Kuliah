-- =====================================================================
-- KPI Promax - Membuat Admin pertama
-- =====================================================================
-- Hanya Admin yang boleh menyetujui akun baru, jadi Admin pertama harus
-- dibuat lewat SQL (chicken-and-egg). Langkah:
--   1. Buka aplikasi -> Daftar, pakai email Anda sendiri (akun masuk antrean).
--   2. Ganti 'EMAIL_ANDA@contoh.com' di bawah (2 tempat) dengan email itu.
--   3. Jalankan di Supabase Dashboard -> SQL Editor, lalu login di aplikasi.
-- SQL Editor berjalan tanpa JWT, jadi trigger penjaga role (0012) mengizinkannya.
-- =====================================================================
begin;

insert into public.employees (nama, email, posisi, departemen, role, tanggal_bergabung, auth_user_id)
select
  coalesce(u.raw_user_meta_data ->> 'nama', split_part(u.email, '@', 1)),
  u.email, 'Administrator', 'Management', 'admin', current_date, u.id
from auth.users u
where lower(u.email) = lower('EMAIL_ANDA@contoh.com')
on conflict (email) do update
  set role = 'admin', auth_user_id = excluded.auth_user_id;

-- Akun ini tidak perlu menunggu persetujuan lagi.
delete from public.signup_requests where lower(email) = lower('EMAIL_ANDA@contoh.com');

-- Cek hasil: harus muncul satu baris ber-role admin.
select nama, email, role, auth_user_id is not null as tertaut
from public.employees where role = 'admin';

commit;

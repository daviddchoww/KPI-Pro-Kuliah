-- =====================================================================
-- KPI Promax - Akun uji coba untuk SEMUA role (HANYA UNTUK TESTING)
-- =====================================================================
-- Membuat akun login (auth.users + auth.identities) untuk 5 karyawan demo
-- dari demo_data.sql dan menautkannya ke baris employees masing-masing:
--
--   Role          Nama            Email               Password
--   admin         Rizky Pratama   rizky@company.com   GANTI_PASSWORD_UJI
--   manager(HR/PM)Dewi Kusuma     dewi@company.com    GANTI_PASSWORD_UJI
--   supervisor    Andi Wijaya     andi@company.com    GANTI_PASSWORD_UJI
--   employee      Budi Santoso    budi@company.com    GANTI_PASSWORD_UJI
--   employee      Siti Rahayu     siti@company.com    GANTI_PASSWORD_UJI
--
-- Ganti 'GANTI_PASSWORD_UJI' (2 tempat: tabel di atas & v_pw) dengan password
-- pilihan Anda sebelum dijalankan. Jangan commit password asli.
-- Email langsung terkonfirmasi (tanpa email verifikasi) dan tidak masuk
-- antrean persetujuan. Jalankan SETELAH demo_data.sql, di Supabase
-- Dashboard -> SQL Editor project Promax (logggtfmidkqnidvfqxv).
-- Aman dijalankan ulang: akun yang sudah ada hanya di-reset password-nya.
--
-- PENTING: aplikasi live publik. Hapus akun ini (bagian HAPUS di bawah)
-- atau ganti password-nya setelah testing selesai.
-- =====================================================================
begin;

do $$
declare
  v_pw   constant text := 'GANTI_PASSWORD_UJI';
  v_rec  record;
  v_uid  uuid;
begin
  for v_rec in
    select e.id as emp_id, e.nama, lower(e.email) as email
    from public.employees e
    where lower(e.email) in ('rizky@company.com', 'dewi@company.com', 'andi@company.com',
                             'budi@company.com', 'siti@company.com')
  loop
    select id into v_uid from auth.users where lower(email) = v_rec.email;

    if v_uid is null then
      v_uid := gen_random_uuid();

      -- Trigger on_auth_user_created akan membuat baris signup_requests;
      -- dihapus di bawah karena akun ini langsung ditautkan.
      insert into auth.users (
        instance_id, id, aud, role, email, encrypted_password,
        email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at,
        confirmation_token, recovery_token, email_change_token_new, email_change
      ) values (
        '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
        v_rec.email, extensions.crypt(v_pw, extensions.gen_salt('bf')),
        now(), '{"provider":"email","providers":["email"]}'::jsonb,
        jsonb_build_object('nama', v_rec.nama),
        now(), now(), '', '', '', ''
      );

      insert into auth.identities (
        id, user_id, provider_id, identity_data, provider,
        last_sign_in_at, created_at, updated_at
      ) values (
        gen_random_uuid(), v_uid, v_uid::text,
        jsonb_build_object('sub', v_uid::text, 'email', v_rec.email, 'email_verified', true),
        'email', now(), now(), now()
      );
    else
      update auth.users
        set encrypted_password = extensions.crypt(v_pw, extensions.gen_salt('bf')),
            email_confirmed_at = coalesce(email_confirmed_at, now()),
            updated_at = now()
      where id = v_uid;
    end if;

    update public.employees set auth_user_id = v_uid where id = v_rec.emp_id;
    delete from public.signup_requests where auth_user_id = v_uid or lower(email) = v_rec.email;
  end loop;
end $$;

-- Cek hasil: harus 5 baris, semua tertaut = true.
select e.nama, e.email, e.role, e.auth_user_id is not null as tertaut,
       u.email_confirmed_at is not null as terkonfirmasi
from public.employees e
left join auth.users u on u.id = e.auth_user_id
where lower(e.email) like '%@company.com'
order by case e.role when 'admin' then 1 when 'manager' then 2 when 'supervisor' then 3 else 4 end, e.nama;

commit;

-- =====================================================================
-- HAPUS akun uji (jalankan terpisah setelah testing selesai):
-- =====================================================================
-- begin;
-- update public.employees set auth_user_id = null where lower(email) like '%@company.com';
-- delete from auth.users where lower(email) in ('rizky@company.com', 'dewi@company.com',
--   'andi@company.com', 'budi@company.com', 'siti@company.com');
-- commit;

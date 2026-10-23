-- =====================================================================
-- KPI Pro - Kunci kolom sensitif di employees
-- =====================================================================
-- Masalah: policy employees_write (is_editor) mengizinkan HR/PM mengubah
-- semua kolom; trigger lama hanya menjaga kolom role. HR bisa mengganti
-- auth_user_id / email, termasuk di baris Admin (eskalasi hak akses).
--
-- Aturan baru (ditegakkan trigger, policy RLS tidak berubah):
-- - DELETE                         : hanya Admin (sama seperti dulu).
-- - Ubah role / email / auth_user_id: hanya Admin.
-- - Baris milik user ber-role admin : non-Admin tidak boleh mengubahnya sama sekali.
-- - INSERT oleh non-Admin           : tidak boleh role admin dan tidak boleh
--                                     langsung menautkan auth_user_id.
-- Proses internal tanpa JWT user (migrasi, trigger Auth, Edge Function
-- service role -> auth.role() bukan 'authenticated'/'anon') tetap diizinkan,
-- mis. ON DELETE SET NULL saat akun Auth dihapus.
--
-- current_employee_role() aman dari baris ganda karena employees.auth_user_id
-- sudah UNIQUE sejak 0004 (constraint employees_auth_user_id_key).
-- =====================================================================

create or replace function public.enforce_employee_role_and_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') not in ('authenticated', 'anon') then
    return coalesce(new, old);
  end if;

  if tg_op = 'DELETE' then
    if not public.is_admin() then
      raise exception 'Hanya Admin yang boleh menghapus karyawan';
    end if;
    return old;
  end if;

  if public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.role = 'admin' then
      raise exception 'Hanya Admin yang boleh membuat akun dengan role Admin';
    end if;
    if new.auth_user_id is not null then
      raise exception 'Hanya Admin yang boleh menautkan akun login';
    end if;
    return new;
  end if;

  -- UPDATE oleh non-Admin
  if old.role = 'admin' then
    raise exception 'Hanya Admin yang boleh mengubah data Admin';
  end if;
  if new.role is distinct from old.role then
    raise exception 'Hanya Admin yang boleh mengubah role karyawan';
  end if;
  if new.email is distinct from old.email then
    raise exception 'Hanya Admin yang boleh mengubah email karyawan';
  end if;
  if new.auth_user_id is distinct from old.auth_user_id then
    raise exception 'Hanya Admin yang boleh mengubah tautan akun login';
  end if;
  return new;
end;
$$;

-- =====================================================================
-- KPI Pro - sembunyikan email dari role Karyawan (di level database)
-- =====================================================================
-- Sebelumnya: RLS select terbuka (using true) untuk semua yang login, jadi
-- Karyawan bisa membaca employees.email & audit_log.user_email lewat API
-- Supabase walaupun UI menyembunyikannya.
--
-- Sekarang: hak SELECT kolom email dicabut dari role `authenticated`.
-- Satu-satunya jalan baca email adalah dua fungsi di bawah, yang hanya
-- mengembalikan data kalau pemanggilnya Admin / HR-PM (is_editor()).
-- INSERT/UPDATE/DELETE tidak berubah (tetap dibatasi RLS 0006).
--
-- PERHATIAN: SELECT sekarang per-kolom. Kalau nanti menambah kolom baru ke
-- employees / audit_log, tambahkan GRANT SELECT (kolom_baru) ke authenticated,
-- dan app tidak boleh lagi memakai select('*') pada dua tabel ini.
-- =====================================================================

revoke select on public.employees from anon, authenticated;
revoke select on public.audit_log from anon, authenticated;

do $$
declare
  cols text;
begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position)
    into cols
    from information_schema.columns
   where table_schema = 'public' and table_name = 'employees' and column_name <> 'email';
  execute format('grant select (%s) on public.employees to authenticated', cols);

  select string_agg(quote_ident(column_name), ', ' order by ordinal_position)
    into cols
    from information_schema.columns
   where table_schema = 'public' and table_name = 'audit_log' and column_name <> 'user_email';
  execute format('grant select (%s) on public.audit_log to authenticated', cols);
end
$$;

create or replace function public.get_employee_emails()
returns table (id uuid, email text)
language sql
stable
security definer
set search_path = public
as $$
  select e.id, e.email from public.employees e where public.is_editor();
$$;

create or replace function public.get_audit_user_emails()
returns table (id uuid, user_email text)
language sql
stable
security definer
set search_path = public
as $$
  select a.id, a.user_email from public.audit_log a where public.is_editor();
$$;

revoke all on function public.get_employee_emails() from public, anon;
revoke all on function public.get_audit_user_emails() from public, anon;
grant execute on function public.get_employee_emails() to authenticated;
grant execute on function public.get_audit_user_emails() to authenticated;

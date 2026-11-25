-- =====================================================================
-- KPI Promax - Hak tabel eksplisit untuk role `authenticated`
-- =====================================================================
-- Masalah: migrasi 0001-0017 mengandalkan default privileges project
-- Supabase lama (semua tabel public otomatis di-GRANT ke anon/authenticated).
-- Project Supabase baru tidak lagi memberi hak itu, sehingga app tidak bisa
-- membaca/menulis projects, kpi_*, man_hours, dll. (ditemukan oleh
-- supabase/qc_roles.sql: "permission denied for table employees").
--
-- Perbaikan: GRANT eksplisit, setara kondisi V0.1. Akses per baris tetap
-- dijaga RLS + trigger (0006, 0011-0017). Pengecualian yang disengaja:
-- - employees & audit_log: SELECT tetap per-kolom (0008/0016, email
--   disembunyikan) -> tidak di-grant SELECT tingkat tabel.
-- - audit_log: tidak ada INSERT/UPDATE/DELETE (hanya diisi trigger, 0013).
-- - signup_requests: hanya SELECT (perubahan lewat RPC approve/reject, 0010).
-- - TRUNCATE dicabut dari anon & authenticated (melewati RLS; app tidak memakainya).
-- Idempoten; aman dijalankan juga di project V0.1.
-- =====================================================================

grant select, insert, update, delete on
  public.projects,
  public.project_phases,
  public.man_hours,
  public.contributions,
  public.kpi_criteria,
  public.kpi_assessments,
  public.project_assignments,
  public.daily_reports
to authenticated;

grant insert, update, delete on public.employees to authenticated;

grant select on public.signup_requests to authenticated;

revoke truncate on all tables in schema public from anon, authenticated;

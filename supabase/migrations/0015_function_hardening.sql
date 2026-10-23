-- =====================================================================
-- KPI Pro - Hardening fungsi SECURITY DEFINER
-- =====================================================================
-- Supabase memberi EXECUTE ke PUBLIC/anon untuk setiap fungsi baru, jadi
-- fungsi security definer bisa dipanggil tanpa login lewat /rest/v1/rpc.
-- - Helper & RPC aplikasi: dicabut dari PUBLIC & anon, diberikan ke
--   authenticated (masih dibutuhkan policy RLS dan app).
-- - Fungsi trigger: dicabut dari semua role API. Trigger tetap jalan karena
--   hak EXECUTE hanya dicek saat CREATE TRIGGER, bukan saat trigger dipicu.
-- Jalankan migrasi ini PALING TERAKHIR supaya mencakup fungsi dari 0010-0014.
-- =====================================================================

revoke execute on function
  public.current_employee_role(),
  public.current_employee_id(),
  public.is_admin(),
  public.is_editor(),
  public.is_member(),
  public.my_access_status(),
  public.get_kpi_ranking(),
  public.approve_signup(uuid, uuid),
  public.reject_signup(uuid),
  public.get_employee_emails(),
  public.get_audit_user_emails()
from public, anon;

grant execute on function
  public.current_employee_role(),
  public.current_employee_id(),
  public.is_admin(),
  public.is_editor(),
  public.is_member(),
  public.my_access_status(),
  public.get_kpi_ranking(),
  public.approve_signup(uuid, uuid),
  public.reject_signup(uuid),
  public.get_employee_emails(),
  public.get_audit_user_emails()
to authenticated;

revoke execute on function
  public.handle_new_auth_user(),
  public.enforce_employee_role_and_delete(),
  public.audit_row_change(),
  public.set_kpi_assessor()
from public, anon, authenticated;

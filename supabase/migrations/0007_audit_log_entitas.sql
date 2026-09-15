-- =====================================================================
-- KPI Pro - Perbaiki check constraint audit_log.entitas
-- =====================================================================
-- Terlewat saat migrasi 0003/0005: constraint masih memakai daftar entitas
-- lama ('Expense' dari fitur Budget yang sudah dihapus), belum memasukkan
-- 'ManHour'. Akibatnya audit log untuk Man Hour gagal tersimpan (23514).
-- =====================================================================

alter table public.audit_log drop constraint if exists audit_log_entitas_check;
alter table public.audit_log
  add constraint audit_log_entitas_check
  check (entitas in ('Project', 'Employee', 'KpiAssessment', 'ProjectPhase', 'KpiCriteria', 'ManHour'));

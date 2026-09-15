-- =====================================================================
-- KPI Pro - Hapus fitur Budget
-- =====================================================================
-- Boss tidak ingin nominal budget project ditampilkan sama sekali.
-- Dihapus total (bukan disembunyikan): tabel expenses dan kolom
-- budget/budget_terpakai di projects.
-- =====================================================================

drop table if exists public.expenses cascade;

alter table public.projects
  drop column if exists budget,
  drop column if exists budget_terpakai;

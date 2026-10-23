-- =====================================================================
-- KPI Pro - Constraint validasi data (bug fungsional)
-- =====================================================================
-- Semua data yang ada sudah dicek memenuhi aturan ini sebelum dipasang.
-- - projects: tanggal selesai & deadline tidak boleh sebelum tanggal mulai.
-- - project_phases: status 'Done' berarti progress 100.
-- - kpi_criteria: skala skor aplikasi tetap 0-100 (lib/scoring.ts), jadi
--   skor_maks dikunci 100. Dulu nilai lain dari API diam-diam dibaca 100.
-- =====================================================================

alter table public.projects drop constraint if exists projects_tanggal_selesai_check;
alter table public.projects
  add constraint projects_tanggal_selesai_check
  check (tanggal_selesai is null or tanggal_mulai is null or tanggal_selesai >= tanggal_mulai);

alter table public.projects drop constraint if exists projects_deadline_check;
alter table public.projects
  add constraint projects_deadline_check
  check (deadline is null or tanggal_mulai is null or deadline >= tanggal_mulai);

alter table public.project_phases drop constraint if exists project_phases_done_progress_check;
alter table public.project_phases
  add constraint project_phases_done_progress_check
  check (status <> 'Done' or progress = 100);

alter table public.kpi_criteria drop constraint if exists kpi_criteria_skor_maks_check;
alter table public.kpi_criteria
  add constraint kpi_criteria_skor_maks_check check (skor_maks = 100);

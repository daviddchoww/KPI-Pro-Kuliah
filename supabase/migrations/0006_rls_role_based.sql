-- =====================================================================
-- KPI Pro - RLS berbasis role (menggantikan akses anon penuh di 0002)
-- =====================================================================
-- Sekarang aplikasi punya login sungguhan (lihat 0004_auth_roles.sql):
-- - SELECT terbuka untuk siapa pun yang sudah login (termasuk Karyawan
--   yang cuma boleh melihat).
-- - INSERT/UPDATE/DELETE cuma untuk Admin & HR/PM (is_editor()).
-- - Khusus tabel employees, aturan ubah kolom role & hapus karyawan
--   lebih ketat lagi (cuma Admin) - ditegakkan lewat trigger di
--   0004_auth_roles.sql, bukan lewat policy di sini.
--
-- Jalankan migrasi ini PALING TERAKHIR (setelah 0003-0005), dan pastikan
-- sudah ada minimal satu akun Admin yang bisa login sebelum akses anon
-- benar-benar dicabut, supaya aplikasi tidak buntu.
-- =====================================================================

alter table public.man_hours enable row level security;

-- Cabut kebijakan anon-terbuka dari 0002_rls.sql.
do $$
declare
  t text;
begin
  foreach t in array array[
    'employees', 'projects', 'project_phases',
    'contributions', 'kpi_criteria', 'kpi_assessments', 'audit_log'
  ]
  loop
    execute format('drop policy if exists %I on public.%I', t || '_anon_all', t);
  end loop;
end
$$;

-- Pasang kebijakan baru: baca untuk semua yang login, tulis cuma editor.
do $$
declare
  t text;
begin
  foreach t in array array[
    'employees', 'projects', 'project_phases', 'contributions',
    'kpi_criteria', 'kpi_assessments', 'audit_log', 'man_hours'
  ]
  loop
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (true)',
      t || '_read', t
    );

    execute format('drop policy if exists %I on public.%I', t || '_write', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.is_editor()) with check (public.is_editor())',
      t || '_write', t
    );
  end loop;
end
$$;

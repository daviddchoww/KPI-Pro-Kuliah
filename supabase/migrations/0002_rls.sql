-- =====================================================================
-- KPI Pro - Row Level Security
-- =====================================================================
-- ⚠️  PERINGATAN KEAMANAN - BACA SEBELUM PAKAI DI PRODUKSI
--
-- Aplikasi ini belum punya lapisan autentikasi: browser memanggil Supabase
-- langsung memakai anon key yang ikut ter-bundle di file JavaScript publik.
-- Artinya SIAPA PUN yang membuka aplikasi (atau sekadar membaca bundle-nya)
-- bisa membaca dan menulis SELURUH data di tabel-tabel ini.
--
-- Policy di bawah menuliskan kenyataan itu secara eksplisit, bukan
-- mengamankannya. Selama belum ada login, jangan simpan data yang benar-benar
-- rahasia (gaji, data pribadi karyawan, dsb) di project Supabase ini.
--
-- Saat autentikasi sudah dipasang nanti, ganti `to anon, authenticated`
-- menjadi `to authenticated` dan tambahkan kondisi kepemilikan pada
-- `using` / `with check` (mis. hanya manager yang boleh menulis penilaian).
-- =====================================================================

alter table public.employees       enable row level security;
alter table public.projects        enable row level security;
alter table public.project_phases  enable row level security;
alter table public.expenses        enable row level security;
alter table public.contributions   enable row level security;
alter table public.kpi_criteria    enable row level security;
alter table public.kpi_assessments enable row level security;
alter table public.audit_log       enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'employees', 'projects', 'project_phases', 'expenses',
    'contributions', 'kpi_criteria', 'kpi_assessments', 'audit_log'
  ]
  loop
    execute format('drop policy if exists %I on public.%I', t || '_anon_all', t);
    execute format(
      'create policy %I on public.%I for all to anon, authenticated using (true) with check (true)',
      t || '_anon_all', t
    );
  end loop;
end
$$;

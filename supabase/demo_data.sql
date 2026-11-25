-- =====================================================================
-- KPI Promax - Data demo (OPSIONAL)
-- =====================================================================
-- Isi sama persis dengan src/data/seed.ts (5 karyawan, 8 kriteria KPI,
-- 3 project + tahapan, man-hour, penugasan, 1 penilaian). Dibuat otomatis
-- dari seed.ts lewat mapper aplikasi (supabaseMappers.ts).
--
-- Jalankan SETELAH migrasi 0001-0017 dan SEBELUM bootstrap_admin.sql,
-- di Supabase Dashboard -> SQL Editor. Aman dijalankan ulang (on conflict do nothing).
-- Lewati file ini kalau ingin mulai dengan database kosong (kriteria KPI
-- lalu harus dibuat sendiri lewat menu Kriteria KPI).
-- =====================================================================
begin;

-- employees (5)
insert into public.employees (id, nama, email, posisi, departemen, role, tanggal_bergabung, auth_user_id) values
  ('11111111-1111-4111-8111-111111111111', 'Budi Santoso', 'budi@company.com', 'Frontend Developer', 'Engineering', 'employee', '2023-03-01', null),
  ('22222222-2222-4222-8222-222222222222', 'Siti Rahayu', 'siti@company.com', 'Backend Developer', 'Engineering', 'employee', '2023-06-15', null),
  ('33333333-3333-4333-8333-333333333333', 'Andi Wijaya', 'andi@company.com', 'QA Engineer', 'Quality', 'employee', '2023-09-10', null),
  ('44444444-4444-4444-8444-444444444444', 'Dewi Kusuma', 'dewi@company.com', 'Project Manager', 'Management', 'manager', '2023-01-10', null),
  ('55555555-5555-4555-8555-555555555555', 'Rizky Pratama', 'rizky@company.com', 'UI/UX Designer', 'Design', 'employee', '2024-02-20', null)
on conflict do nothing;

-- kpi_criteria (8)
insert into public.kpi_criteria (id, nama, deskripsi, tipe, skor_maks, aktif, urutan) values
  ('e1111111-1111-4111-8111-111111111111', 'Kecepatan Kerja', 'Apakah karyawan menyelesaikan tugas tepat waktu atau sering terlambat?', 'hardskill', 100, true, 1),
  ('e1111111-2222-4222-8222-222222222222', 'Kualitas Hasil Kerja', 'Apakah output pekerjaan memenuhi standar kualitas yang ditetapkan?', 'hardskill', 100, true, 2),
  ('e1111111-3333-4333-8333-333333333333', 'Tingkat Error/Bug', 'Seberapa banyak error atau bug yang dihasilkan dalam pekerjaan?', 'hardskill', 100, true, 3),
  ('e1111111-4444-4444-8444-444444444444', 'Penguasaan Teknologi', 'Seberapa baik karyawan menguasai tools dan teknologi yang digunakan?', 'hardskill', 100, true, 4),
  ('e2222222-1111-4111-8111-111111111111', 'Komunikasi', 'Kemampuan berkomunikasi dengan tim dan stakeholder', 'softskill', 100, true, 1),
  ('e2222222-2222-4222-8222-222222222222', 'Kerja Tim', 'Kemampuan bekerja sama dan berkolaborasi dalam tim', 'softskill', 100, true, 2),
  ('e2222222-3333-4333-8333-333333333333', 'Inisiatif & Kreativitas', 'Apakah karyawan aktif memberikan ide dan solusi?', 'softskill', 100, true, 3),
  ('e2222222-4444-4444-8444-444444444444', 'Adaptabilitas', 'Kemampuan beradaptasi dengan perubahan dan situasi baru', 'softskill', 100, true, 4)
on conflict do nothing;

-- projects (3)
insert into public.projects (id, nama, deskripsi, status, manager_id, tanggal_mulai, tanggal_selesai, deadline, quality_score, team_performance, issue_handling, completion_rate, member_ids, created_at) values
  ('a1111111-1111-4111-8111-111111111111', 'Sistem E-Commerce Toko Online', 'Pengembangan platform e-commerce untuk penjualan produk online, mencakup katalog, keranjang, dan pembayaran.', 'Ongoing', '44444444-4444-4444-8444-444444444444', '2024-11-01', null, '2025-06-30', 95, 80, 100, 55, '{"11111111-1111-4111-8111-111111111111","22222222-2222-4222-8222-222222222222","33333333-3333-4333-8333-333333333333","55555555-5555-4555-8555-555555555555"}', '2024-11-01T09:00:00.000Z'),
  ('a2222222-2222-4222-8222-222222222222', 'Aplikasi Mobile HR Internal', 'Aplikasi mobile untuk pengajuan cuti, absensi, dan slip gaji karyawan.', 'Ongoing', '44444444-4444-4444-8444-444444444444', '2024-10-01', null, '2025-03-31', 88, 85, 90, 90, '{"11111111-1111-4111-8111-111111111111","22222222-2222-4222-8222-222222222222"}', '2024-10-01T09:00:00.000Z'),
  ('a3333333-3333-4333-8333-333333333333', 'Dashboard Analytics Data', 'Dashboard internal untuk visualisasi data penjualan dan operasional perusahaan.', 'Planning', '44444444-4444-4444-8444-444444444444', null, null, '2025-09-30', 0, 0, 0, 5, '{"33333333-3333-4333-8333-333333333333","55555555-5555-4555-8555-555555555555"}', '2025-08-01T09:00:00.000Z')
on conflict do nothing;

-- project_phases (3)
insert into public.project_phases (id, project_id, nama, bobot, pic_id, deadline, status, progress) values
  ('b1111111-1111-4111-8111-111111111111', 'a1111111-1111-4111-8111-111111111111', 'Front End', 40, '11111111-1111-4111-8111-111111111111', '2025-04-30', 'In Progress', 70),
  ('b2222222-2222-4222-8222-222222222222', 'a1111111-1111-4111-8111-111111111111', 'Back End', 40, '22222222-2222-4222-8222-222222222222', '2025-05-15', 'In Progress', 50),
  ('b3333333-3333-4333-8333-333333333333', 'a1111111-1111-4111-8111-111111111111', 'QA', 20, '33333333-3333-4333-8333-333333333333', '2025-06-15', 'Not Started', 0)
on conflict do nothing;

-- man_hours (3)
insert into public.man_hours (id, project_id, employee_id, tanggal, jam, keterangan) values
  ('c1111111-1111-4111-8111-111111111111', 'a1111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', '2024-11-10', 8, 'Implementasi halaman katalog produk.'),
  ('c2222222-2222-4222-8222-222222222222', 'a1111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', '2024-12-05', 6.5, 'Integrasi API pembayaran.'),
  ('c3333333-3333-4333-8333-333333333333', 'a1111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', '2025-01-20', 4, 'Regression testing modul pembayaran.')
on conflict do nothing;

-- contributions (8)
insert into public.contributions (id, project_id, employee_id, persentase) values
  ('d1111111-1111-4111-8111-111111111111', 'a1111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 35),
  ('d1111111-2222-4222-8222-222222222222', 'a1111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', 30),
  ('d1111111-3333-4333-8333-333333333333', 'a1111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', 20),
  ('d1111111-4444-4444-8444-444444444444', 'a1111111-1111-4111-8111-111111111111', '55555555-5555-4555-8555-555555555555', 15),
  ('d2222222-1111-4111-8111-111111111111', 'a2222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111', 60),
  ('d2222222-2222-4222-8222-222222222222', 'a2222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222', 40),
  ('d3333333-1111-4111-8111-111111111111', 'a3333333-3333-4333-8333-333333333333', '33333333-3333-4333-8333-333333333333', 50),
  ('d3333333-2222-4222-8222-222222222222', 'a3333333-3333-4333-8333-333333333333', '55555555-5555-4555-8555-555555555555', 50)
on conflict do nothing;

-- project_assignments (8)
insert into public.project_assignments (id, project_id, employee_id, tanggal_masuk, tanggal_keluar, alasan_keluar, pindah_ke_project_id) values
  ('c196307c-f364-4185-966a-4ba920b85d36', 'a1111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', '2024-11-01', null, null, null),
  ('2e834b19-4619-4a56-9fa1-220ed9fa3e94', 'a1111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', '2024-11-01', null, null, null),
  ('c6591896-f9b1-4312-a957-ef5b4a75e278', 'a1111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', '2024-11-01', null, null, null),
  ('43b3bbb8-339b-4a3b-858a-547f666f17b3', 'a1111111-1111-4111-8111-111111111111', '55555555-5555-4555-8555-555555555555', '2024-11-01', null, null, null),
  ('43d406cc-2af3-4a4c-b0d5-386be1e8c4aa', 'a2222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111', '2024-10-01', null, null, null),
  ('f1ddec09-e295-47a2-86ba-e515b7aa2b7f', 'a2222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222', '2024-10-01', null, null, null),
  ('093b5175-d2b3-47b3-a095-5b3bea2a473d', 'a3333333-3333-4333-8333-333333333333', '33333333-3333-4333-8333-333333333333', '2025-08-01', null, null, null),
  ('b3dfd0dc-4817-4959-bae5-ee761ba7a456', 'a3333333-3333-4333-8333-333333333333', '55555555-5555-4555-8555-555555555555', '2025-08-01', null, null, null)
on conflict do nothing;

-- kpi_assessments: trigger penilai otomatis (0011) dimatikan sebentar supaya
-- penilai demo tetap tercatat (SQL Editor tidak punya akun login).
alter table public.kpi_assessments disable trigger kpi_assessments_set_assessor;
-- kpi_assessments (1)
insert into public.kpi_assessments (id, employee_id, penilai_id, periode, project_id, scores, total_score, rating, strength, weakness, recommendation, created_at) values
  ('f1111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', '44444444-4444-4444-8444-444444444444', 'Q1 2025', 'a1111111-1111-4111-8111-111111111111', '[{"criteriaId":"e1111111-1111-4111-8111-111111111111","nilai":96,"catatan":""},{"criteriaId":"e1111111-2222-4222-8222-222222222222","nilai":96,"catatan":""},{"criteriaId":"e1111111-3333-4333-8333-333333333333","nilai":96,"catatan":""},{"criteriaId":"e1111111-4444-4444-8444-444444444444","nilai":96,"catatan":""},{"criteriaId":"e2222222-1111-4111-8111-111111111111","nilai":96,"catatan":""},{"criteriaId":"e2222222-2222-4222-8222-222222222222","nilai":96,"catatan":""},{"criteriaId":"e2222222-3333-4333-8333-333333333333","nilai":96,"catatan":""},{"criteriaId":"e2222222-4444-4444-8444-444444444444","nilai":96,"catatan":""}]'::jsonb, 96, 'Top Performer', 'Penguasaan teknologi backend sangat baik dan konsisten memenuhi deadline.', 'Perlu lebih proaktif berbagi progres ke tim non-teknis.', 'Ikutkan pelatihan leadership untuk persiapan jenjang senior.', '2025-01-15T10:00:00.000Z')
on conflict do nothing;
alter table public.kpi_assessments enable trigger kpi_assessments_set_assessor;
commit;

-- =====================================================================
-- KPI Promax - QC hak akses per role (Admin, HR/PM, Supervisor, Karyawan)
-- =====================================================================
-- Jalankan di Supabase Dashboard -> SQL Editor SETELAH migrasi 0001-0017
-- dan demo_data.sql. Skrip ini:
--   1. membuat 5 akun Auth sementara + menautkannya ke karyawan demo,
--   2. berganti identitas (role `authenticated` + JWT simulasi, sama seperti
--      login sungguhan) dan menguji aturan RLS/trigger tiap role,
--   3. SELALU diakhiri RAISE EXCEPTION berisi laporan -> seluruh transaksi
--      dibatalkan. Tidak ada akun/data uji yang tertinggal.
-- Laporan muncul sebagai pesan "error" di panel hasil: baris ✅ = lulus,
-- ❌ = gagal. Judul memuat ringkasan "N lulus, M gagal".
-- =====================================================================
do $qc$
declare
  -- karyawan demo (supabase/demo_data.sql)
  e_rizky  constant uuid := '55555555-5555-4555-8555-555555555555'; -- -> Admin
  e_dewi   constant uuid := '44444444-4444-4444-8444-444444444444'; -- HR/PM
  e_andi   constant uuid := '33333333-3333-4333-8333-333333333333'; -- -> Supervisor
  e_budi   constant uuid := '11111111-1111-4111-8111-111111111111'; -- Karyawan
  e_siti   constant uuid := '22222222-2222-4222-8222-222222222222'; -- Karyawan (punya penilaian)
  p_ecom   constant uuid := 'a1111111-1111-4111-8111-111111111111';
  p_dash   constant uuid := 'a3333333-3333-4333-8333-333333333333'; -- Budi tidak ditugaskan
  ph_fe    constant uuid := 'b1111111-1111-4111-8111-111111111111';
  -- akun Auth sementara
  u_admin  constant uuid := 'aaaa0000-0000-4000-8000-000000000001';
  u_hr     constant uuid := 'aaaa0000-0000-4000-8000-000000000002';
  u_spv    constant uuid := 'aaaa0000-0000-4000-8000-000000000003';
  u_emp    constant uuid := 'aaaa0000-0000-4000-8000-000000000004';
  u_new    constant uuid := 'aaaa0000-0000-4000-8000-000000000005';

  rep text := '';
  n int;
  v uuid;
  t_total int;
  req_id uuid;
  report_id uuid;
  report2_id uuid;
  ph_nilai numeric;
  ph_jml int;
  crit jsonb;
begin
  -- ------------------------------------------------------------ setup
  insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values
    ('00000000-0000-0000-0000-000000000000', u_admin, 'authenticated', 'authenticated', 'qc-admin@promax.test', '{}', '{"nama":"QC Admin"}', now(), now()),
    ('00000000-0000-0000-0000-000000000000', u_hr,    'authenticated', 'authenticated', 'qc-hr@promax.test',    '{}', '{"nama":"QC HR"}',    now(), now()),
    ('00000000-0000-0000-0000-000000000000', u_spv,   'authenticated', 'authenticated', 'qc-spv@promax.test',   '{}', '{"nama":"QC Spv"}',   now(), now()),
    ('00000000-0000-0000-0000-000000000000', u_emp,   'authenticated', 'authenticated', 'qc-emp@promax.test',   '{}', '{"nama":"QC Emp"}',   now(), now()),
    ('00000000-0000-0000-0000-000000000000', u_new,   'authenticated', 'authenticated', 'qc-new@promax.test',   '{}', '{"nama":"QC Baru"}',  now(), now());

  update public.employees set role = 'admin',      auth_user_id = u_admin where id = e_rizky;
  update public.employees set                       auth_user_id = u_hr    where id = e_dewi;
  update public.employees set role = 'supervisor', auth_user_id = u_spv   where id = e_andi;
  update public.employees set                       auth_user_id = u_emp   where id = e_budi;
  delete from public.signup_requests where auth_user_id in (u_admin, u_hr, u_spv, u_emp);
  select id into req_id from public.signup_requests where auth_user_id = u_new;
  rep := rep || case when req_id is not null then '✅' else '❌' end || ' [Setup] Akun baru otomatis masuk antrean persetujuan' || E'\n';
  select count(*) into t_total from public.employees;
  select jsonb_agg(jsonb_build_object('criteriaId', id, 'nilai', 80, 'catatan', '')) into crit
    from public.kpi_criteria where aktif;

  -- ============================================================ ADMIN
  perform set_config('request.jwt.claims', json_build_object('sub', u_admin, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.employees;
  rep := rep || case when n = t_total then '✅' else '❌' end || format(' [Admin] Melihat semua karyawan (%s/%s)', n, t_total) || E'\n';
  select count(*) into n from public.signup_requests;
  rep := rep || case when n >= 1 then '✅' else '❌' end || format(' [Admin] Melihat antrean pendaftaran (%s)', n) || E'\n';

  update public.employees set role = 'supervisor' where id = e_siti;
  get diagnostics n = row_count;
  rep := rep || case when n = 1 then '✅' else '❌' end || ' [Admin] Bisa mengubah role karyawan (Siti -> Supervisor)' || E'\n';
  update public.employees set role = 'employee' where id = e_siti;

  begin
    v := public.approve_signup(req_id, null);
    select count(*) into n from public.employees where id = v and role = 'employee' and auth_user_id = u_new;
    rep := rep || case when n = 1 then '✅' else '❌' end || ' [Admin] Menyetujui pendaftaran baru -> karyawan role Karyawan' || E'\n';
  exception when others then
    rep := rep || '❌ [Admin] Menyetujui pendaftaran: ' || sqlerrm || E'\n';
  end;

  select count(*) into n from public.get_kpi_ranking();
  rep := rep || case when n >= 1 then '✅' else '❌' end || format(' [Admin] Melihat ranking KPI (%s baris)', n) || E'\n';

  -- ============================================================ HR/PM
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', u_hr, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.employees;
  rep := rep || case when n = t_total + 1 then '✅' else '❌' end || format(' [HR/PM] Melihat semua karyawan (%s)', n) || E'\n';
  select count(*) into n from public.signup_requests;
  rep := rep || case when n = 0 then '✅' else '❌' end || ' [HR/PM] Tidak melihat antrean pendaftaran (khusus Admin)' || E'\n';
  begin
    update public.employees set role = 'admin' where id = e_budi;
    rep := rep || '❌ [HR/PM] Bisa mengubah role (seharusnya ditolak)' || E'\n';
  exception when others then
    rep := rep || '✅ [HR/PM] Ditolak mengubah role: ' || sqlerrm || E'\n';
  end;
  begin
    perform public.approve_signup(gen_random_uuid(), null);
    rep := rep || '❌ [HR/PM] Bisa menyetujui pendaftaran' || E'\n';
  exception when others then
    rep := rep || '✅ [HR/PM] Ditolak menyetujui pendaftaran: ' || sqlerrm || E'\n';
  end;
  begin
    insert into public.projects (nama, status) values ('QC Project HR', 'Planning');
    rep := rep || '✅ [HR/PM] Bisa membuat project' || E'\n';
  exception when others then
    rep := rep || '❌ [HR/PM] Gagal membuat project: ' || sqlerrm || E'\n';
  end;
  begin
    insert into public.kpi_assessments (employee_id, periode, scores, total_score, rating)
    values (e_budi, 'QC 2026', crit, 80, 'Average') returning id into v;
    select count(*) into n from public.kpi_assessments where id = v and penilai_id = e_dewi;
    rep := rep || case when n = 1 then '✅' else '❌' end || ' [HR/PM] Menilai KPI Karyawan, penilai otomatis = dirinya' || E'\n';
  exception when others then
    rep := rep || '❌ [HR/PM] Gagal menilai KPI: ' || sqlerrm || E'\n';
  end;
  begin
    insert into public.kpi_assessments (employee_id, periode, scores, total_score, rating)
    values (e_dewi, 'QC 2026', crit, 80, 'Average');
    rep := rep || '❌ [HR/PM] Bisa menilai HR/PM (seharusnya hanya role Karyawan)' || E'\n';
  exception when others then
    rep := rep || '✅ [HR/PM] Ditolak menilai non-Karyawan: ' || sqlerrm || E'\n';
  end;
  delete from public.kpi_assessments where employee_id = e_siti;
  get diagnostics n = row_count;
  rep := rep || case when n = 0 then '✅' else '❌' end || ' [HR/PM] Tidak bisa menghapus penilaian (khusus Admin)' || E'\n';
  select count(*) into n from public.audit_log;
  rep := rep || case when n >= 1 then '✅' else '❌' end || format(' [HR/PM] Melihat riwayat perubahan (%s entri)', n) || E'\n';

  -- ============================================================ SUPERVISOR
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', u_spv, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.employees;
  rep := rep || case when n = 1 then '✅' else '❌' end || format(' [Supervisor] Hanya melihat data dirinya di karyawan (%s)', n) || E'\n';
  select count(*) into n from public.projects;
  rep := rep || case when n = 0 then '✅' else '❌' end || ' [Supervisor] Tidak melihat data project/KPI editor' || E'\n';
  select count(*) into n from public.kpi_assessments;
  rep := rep || case when n = 0 then '✅' else '❌' end || ' [Supervisor] Tidak melihat penilaian orang lain' || E'\n';
  select count(*) into n from public.audit_log;
  rep := rep || case when n = 0 then '✅' else '❌' end || ' [Supervisor] Tidak melihat riwayat perubahan' || E'\n';
  begin
    insert into public.projects (nama, status) values ('QC Project Spv', 'Planning');
    rep := rep || '❌ [Supervisor] Bisa membuat project' || E'\n';
  exception when others then
    rep := rep || '✅ [Supervisor] Ditolak membuat project: ' || sqlerrm || E'\n';
  end;
  begin
    select count(*) into n from public.get_kpi_ranking();
    rep := rep || case when n = 0 then '✅' else '❌' end || format(' [Supervisor] Ranking tidak terbuka (%s baris)', n) || E'\n';
  exception when others then
    rep := rep || '✅ [Supervisor] Ranking ditolak: ' || sqlerrm || E'\n';
  end;

  -- ============================================================ KARYAWAN
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', u_emp, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.employees;
  rep := rep || case when n = 1 then '✅' else '❌' end || format(' [Karyawan] Hanya melihat data dirinya (%s)', n) || E'\n';
  select count(*) into n from public.projects;
  rep := rep || case when n = 0 then '✅' else '❌' end || ' [Karyawan] Tidak melihat tabel project (menu editor)' || E'\n';
  select count(*) into n from public.kpi_assessments where employee_id <> e_budi;
  rep := rep || case when n = 0 then '✅' else '❌' end || ' [Karyawan] Tidak melihat penilaian karyawan lain' || E'\n';
  select count(*) into n from public.kpi_assessments where employee_id = e_budi;
  rep := rep || case when n = 1 then '✅' else '❌' end || format(' [Karyawan] Melihat penilaian miliknya sendiri (%s)', n) || E'\n';
  begin
    update public.employees set role = 'admin' where id = e_budi;
    get diagnostics n = row_count;
    rep := rep || case when n = 0 then '✅' else '❌' end || ' [Karyawan] Tidak bisa menaikkan role sendiri' || E'\n';
  exception when others then
    rep := rep || '✅ [Karyawan] Ditolak menaikkan role sendiri: ' || sqlerrm || E'\n';
  end;
  begin
    insert into public.kpi_assessments (employee_id, periode, scores, total_score, rating)
    values (e_budi, 'QC 2027', crit, 99, 'Top Performer');
    rep := rep || '❌ [Karyawan] Bisa menilai dirinya sendiri' || E'\n';
  exception when others then
    rep := rep || '✅ [Karyawan] Ditolak membuat penilaian: ' || sqlerrm || E'\n';
  end;
  begin
    insert into public.daily_reports (project_id, phase_id, employee_id, pekerjaan, target, penanggung_jawab_id)
    values (p_ecom, ph_fe, e_budi, 'QC: implementasi halaman katalog', 'Selesai 80%', e_andi)
    returning id into report_id;
    rep := rep || '✅ [Karyawan] Mengisi laporan harian (PJ = Supervisor)' || E'\n';
    insert into public.daily_reports (project_id, phase_id, employee_id, pekerjaan, target, penanggung_jawab_id)
    values (p_ecom, ph_fe, e_budi, 'QC: laporan kedua', 'Selesai', e_andi)
    returning id into report2_id;
  exception when others then
    rep := rep || '❌ [Karyawan] Gagal mengisi laporan harian: ' || sqlerrm || E'\n';
  end;
  begin
    insert into public.daily_reports (project_id, phase_id, employee_id, pekerjaan, target, penanggung_jawab_id)
    values (p_ecom, ph_fe, e_budi, 'QC', 'QC', e_budi);
    rep := rep || '❌ [Karyawan] Bisa memilih diri sendiri sebagai PJ' || E'\n';
  exception when others then
    rep := rep || '✅ [Karyawan] Ditolak PJ diri sendiri: ' || sqlerrm || E'\n';
  end;
  begin
    insert into public.daily_reports (project_id, phase_id, employee_id, pekerjaan, target, penanggung_jawab_id)
    values (p_ecom, ph_fe, e_budi, 'QC', 'QC', e_siti);
    rep := rep || '❌ [Karyawan] Bisa memilih sesama Karyawan sebagai PJ' || E'\n';
  exception when others then
    rep := rep || '✅ [Karyawan] Ditolak PJ sesama Karyawan: ' || sqlerrm || E'\n';
  end;
  begin
    insert into public.daily_reports (project_id, employee_id, pekerjaan, target, penanggung_jawab_id)
    values (p_dash, e_budi, 'QC', 'QC', e_andi);
    rep := rep || '❌ [Karyawan] Bisa lapor di project yang bukan tugasnya' || E'\n';
  exception when others then
    rep := rep || '✅ [Karyawan] Ditolak lapor di project lain: ' || sqlerrm || E'\n';
  end;

  -- ============================================================ ALUR KONFIRMASI
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', u_hr, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    update public.daily_reports set status = 'Dikonfirmasi', bonus_point = 10 where id = report_id;
    get diagnostics n = row_count;
    rep := rep || case when n = 0 then '✅' else '❌' end || ' [HR/PM] Tidak bisa mengonfirmasi laporan yang PJ-nya orang lain' || E'\n';
  exception when others then
    rep := rep || '✅ [HR/PM] Ditolak mengonfirmasi laporan orang lain: ' || sqlerrm || E'\n';
  end;

  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', u_spv, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.daily_reports where id = report_id;
  rep := rep || case when n = 1 then '✅' else '❌' end || ' [Supervisor] Melihat laporan yang memilih dirinya sebagai PJ' || E'\n';
  begin
    update public.daily_reports set status = 'Dikonfirmasi', bonus_point = 20 where id = report_id;
    rep := rep || '❌ [Supervisor] Bisa mengonfirmasi tanpa mengisi nilai' || E'\n';
  exception when others then
    rep := rep || '✅ [Supervisor] Konfirmasi tanpa nilai ditolak: ' || sqlerrm || E'\n';
  end;
  begin
    update public.daily_reports set status = 'Dikonfirmasi', bonus_point = 20, nilai = 90 where id = report_id;
    get diagnostics n = row_count;
    rep := rep || case when n = 1 then '✅' else '❌' end || ' [Supervisor] Mengonfirmasi laporan: nilai 90 + bonus 20 point' || E'\n';
  exception when others then
    rep := rep || '❌ [Supervisor] Gagal mengonfirmasi: ' || sqlerrm || E'\n';
  end;
  begin
    update public.daily_reports set status = 'Dikonfirmasi', nilai = 70 where id = report2_id;
  exception when others then
    rep := rep || '❌ [Supervisor] Gagal mengonfirmasi laporan kedua: ' || sqlerrm || E'\n';
  end;

  execute 'reset role';
  select nilai, jumlah_laporan_dinilai into ph_nilai, ph_jml from public.project_phases where id = ph_fe;
  rep := rep || case when ph_nilai = 80.0 and ph_jml = 2 then '✅' else '❌' end
    || format(' [Otomatis] Nilai tahapan = rata-rata laporan (90 & 70 -> %s, %s laporan)', ph_nilai, ph_jml) || E'\n';

  perform set_config('request.jwt.claims', json_build_object('sub', u_spv, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  update public.daily_reports set status = 'Ditolak', catatan_pj = 'QC: ulangi' where id = report2_id;
  execute 'reset role';
  select nilai, jumlah_laporan_dinilai into ph_nilai, ph_jml from public.project_phases where id = ph_fe;
  rep := rep || case when ph_nilai = 90.0 and ph_jml = 1 then '✅' else '❌' end
    || format(' [Otomatis] Laporan ditolak keluar dari rata-rata (-> %s, %s laporan)', ph_nilai, ph_jml) || E'\n';
  select count(*) into n from public.daily_reports where id = report2_id and nilai is null;
  rep := rep || case when n = 1 then '✅' else '❌' end || ' [Otomatis] Nilai laporan ditolak dikosongkan' || E'\n';

  perform set_config('request.jwt.claims', json_build_object('sub', u_hr, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  update public.project_phases set nilai = 10, jumlah_laporan_dinilai = 99 where id = ph_fe;
  execute 'reset role';
  select nilai, jumlah_laporan_dinilai into ph_nilai, ph_jml from public.project_phases where id = ph_fe;
  rep := rep || case when ph_nilai = 90.0 and ph_jml = 1 then '✅' else '❌' end
    || ' [HR/PM] Tidak bisa mengubah nilai tahapan secara manual' || E'\n';

  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', u_emp, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    update public.daily_reports set nilai = 100 where id = report_id;
    rep := rep || '❌ [Karyawan] Bisa mengubah nilai laporannya sendiri' || E'\n';
  exception when others then
    rep := rep || '✅ [Karyawan] Ditolak mengubah nilai laporannya: ' || sqlerrm || E'\n';
  end;
  begin
    update public.daily_reports set pekerjaan = 'QC: diubah setelah dikonfirmasi' where id = report_id;
    rep := rep || '❌ [Karyawan] Bisa mengubah laporan yang sudah dikonfirmasi' || E'\n';
  exception when others then
    rep := rep || '✅ [Karyawan] Ditolak mengubah laporan terkonfirmasi: ' || sqlerrm || E'\n';
  end;
  begin
    delete from public.daily_reports where id = report_id;
    rep := rep || '❌ [Karyawan] Bisa menghapus laporan yang sudah dikonfirmasi' || E'\n';
  exception when others then
    rep := rep || '✅ [Karyawan] Ditolak menghapus laporan terkonfirmasi: ' || sqlerrm || E'\n';
  end;

  -- ============================================================ ADMIN (hapus)
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', u_admin, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  delete from public.kpi_assessments where employee_id = e_siti;
  get diagnostics n = row_count;
  rep := rep || case when n = 1 then '✅' else '❌' end || ' [Admin] Bisa menghapus penilaian' || E'\n';

  execute 'reset role';
  raise exception E'QC KPI Promax: % lulus, % gagal (semua perubahan uji DIBATALKAN)\n%',
    (length(rep) - length(replace(rep, '✅', ''))) / length('✅'),
    (length(rep) - length(replace(rep, '❌', ''))) / length('❌'),
    rep;
end
$qc$;

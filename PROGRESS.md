# KPI Promax (clone redesign dari KPI Vista Maritim Indonesia V0.1) — Rekap Progress

> Baca ini dulu kalau lanjut kerja di sesi berikutnya — semua konteks penting ada di sini.
> Bagian **"KPI PROMAX"** di bawah adalah status repo ini. Semua bagian setelahnya adalah
> riwayat V0.1 (folder `KPI V0.1`), dan referensi Supabase/Vercel di sana **milik V0.1**,
> bukan milik Promax.

---

## KPI PROMAX — SESI 2026-11-25 (terbaru)

- **Asal:** `git clone` lokal dari `KPI V0.1` @ `d867dff` ke folder `KPI Promax`. Remote `origin`
  dihapus; `.env.local` & `.vercel` V0.1 tidak ikut, jadi repo ini tidak bisa menyentuh backend V0.1.
- **Redesign UI "Maritime Command"** (spec & plan di `docs/superpowers/`), dipandu skill UI/UX Pro Max
  (palet Analytics/GIS Dashboard, font Friendly SaaS, data-dense + minimal) dan alur Superpowers
  (brainstorming → writing-plans → eksekusi). Logika bisnis, role, dan skema DB **tidak berubah**.
  - Token terang/gelap di `index.css`, toggle tema (terang/gelap/sistem), font Plus Jakarta Sans lokal.
  - Primitive `components/ui/*`; tombol & input di semua form diganti lewat codemod.
  - Layout baru: sidebar navy bergrup (ciut default di tablet), topbar + breadcrumb, bottom nav mobile
    (maks. 5 slot), AuthShell split untuk Login/Daftar/Menunggu Persetujuan.
  - Dashboard bento + hero skor karyawan, podium ranking, skor KPI live lengket di form, banner profil,
    404 baru, PasswordInput (tampilkan/sembunyikan), skeleton & lazy-load per route.
  - Animasi Recharts dimatikan bila `prefers-reduced-motion`.
- **Verifikasi:** 47 test lolos (30 lama + 17 baru: tema, button, nav per role), `tsc`/lint/build bersih.
  QA visual dengan Edge headless di 390/820/1440 px, terang & gelap, role Karyawan dan HR/PM
  (sesi disimulasikan lewat hook dev `window.__kpiQa`, data seed, mode offline).
- **LIVE (2026-11-25):** https://kpi-promax.vercel.app — Vercel akun `davidchow897`, project `davidchow897s-projects/kpi-promax`
  (deploy CLI: `npx vercel@latest deploy --prod --yes --build-env VITE_SUPABASE_URL=... --build-env VITE_SUPABASE_ANON_KEY=...`;
  folder sudah di-`vercel link`, `.vercel/` lokal & di-gitignore). Deployment publik (HTTP 200).
- **Supabase Promax:** project `logggtfmidkqnidvfqxv` (org DavidChow897, nama tampilan "KPI Pro" — BUKAN project V0.1
  `ifqprxfyfdadkohrslak`). Kunci yang dipakai app = publishable key (`sb_publishable_...`). Migrasi 0001–0017 + `demo_data.sql`
  dijalankan via SQL Editor (cek: 5 karyawan, 8 kriteria, 3 project, 1 penilaian). Site URL = domain Vercel di atas.
- **QC per role (2026-11-25):** `supabase/qc_roles.sql` dijalankan di project Promax → **37 lulus, 0 gagal**
  (Admin/HR-PM/Supervisor/Karyawan: baca data, ubah role, persetujuan akun, penilaian KPI, laporan harian &
  konfirmasi; semua di-ROLLBACK). Run pertama menemukan bug: project Supabase baru TIDAK memberi hak tabel
  otomatis → app tidak bisa baca/tulis. Diperbaiki `0018_explicit_table_grants.sql` (sudah dijalankan; juga
  mencabut TRUNCATE dari anon/authenticated).
- **Role demo permanen:** Rizky = Admin, Dewi = HR/PM, Andi = Supervisor, Budi & Siti = Karyawan (DB + demo_data.sql).
- **UI per role** dicek di harness lokal offline: menu & redirect sesuai role; dropdown Role khusus Admin.
  Bug ditemukan & diperbaiki: animasi `pop-in` menggeser dialog ke kiri-atas (translate ganda dengan Tailwind v4).
- **Nilai berjenjang (0019, LIVE):** PJ wajib memberi nilai 0–100 saat konfirmasi laporan harian (bonus point tetap
  terpisah). Nilai tahapan = rata-rata laporan terkonfirmasi (trigger DB, dikunci dari app); nilai project = rata-rata
  BIASA tahapan bernilai (tahapan kosong tidak dihitung, `computeProjectScore`); completion otomatis dari progress
  tahapan. Input Quality/Team/Issue/Completion di form project dihapus (kolom DB dibiarkan). KPI karyawan tetap terpisah.
  QC 43/43 lulus. Store menyegarkan nilai tahapan via `useRefreshPhaseScores` (detail/daftar project, dashboard).
- **Admin pertama:** David Chow (davidchow336@uvers.ac.id) dijadikan admin via bootstrap_admin.sql.
- **Branding:** teks Vista Maritim dihapus; tagline "Performance Command Center", logo "P." baru.
- **Sudah:** Admin pertama dibuat. **Belum:** deploy Edge Function `delete-auth-user`,
  Redirect URLs, keputusan "Confirm email".
- **Belum dicek di backend sungguhan:** alur Laporan Harian/Konfirmasi dengan data asli
  (di QA offline RPC-nya gagal, wajar), unggah foto profil, dan Edge Function.

---

## SESI 2026-10-30 — Laporan Harian, role Supervisor, penugasan project (terbaru)

- **Migrasi `0017_daily_reports_and_assignments`** (SUDAH LIVE via MCP, setelah 27 skenario lolos dalam transaksi ROLLBACK + 15 skenario tambahan untuk penugasan):
  - Role baru **`supervisor`** (Supervisor/QC): bukan editor, tidak dinilai KPI. `is_member()` diperluas, helper baru `is_reviewer()` (Admin/HR-PM/Supervisor) & `today_wib()`.
  - Tabel **`project_assignments`**: riwayat masuk/keluar karyawan per project (tanggal masuk, tanggal keluar inklusif, alasan: Pindah project / Berhenti bekerja / Project selesai, project tujuan). Satu penugasan aktif per karyawan per project. Backfill dari `member_ids` lama (4 baris). `projects.member_ids` tetap = anggota aktif (ditulis app).
  - Tabel **`daily_reports`**: diisi karyawan SENDIRI per tahapan: pekerjaan hari ini, target (teks), penanggung jawab (dipilih karyawan dari Admin/HR-PM/Supervisor). Boleh beberapa laporan per hari. Tanggal dipaksa hari ini (WIB) oleh server; harus sedang ditugaskan di project itu. PJ (atau Admin) mengonfirmasi/menolak + **bonus point 0–30**. Laporan ditolak lalu diperbaiki → otomatis Menunggu lagi. Terkonfirmasi tidak bisa diubah/dihapus pemilik. Semua aturan di trigger `guard_daily_report`.
  - RPC: `get_my_active_projects`, `get_my_report_phases`, `get_report_reviewers`, `get_my_daily_reports`, `get_review_daily_reports` (Admin `p_all`).
- **Frontend:** menu **Laporan Harian** (`/laporan-harian`, semua role) & **Konfirmasi Laporan** (`/konfirmasi-laporan`, Admin/HR-PM/Supervisor; pilih banyak → konfirmasi sekaligus). Supervisor tidak punya Dashboard KPI (diarahkan ke Konfirmasi). Detail project: kartu **Tim & Penugasan** (tambah dengan tanggal masuk, keluarkan/pindahkan ke project berjalan, riwayat keluar + durasi hari) dan kartu **Laporan Harian** (per tahapan / rekap per karyawan: jumlah dikonfirmasi & total bonus, daftar yang belum lapor hari ini). Form edit project tidak lagi mengubah anggota tim (lewat kartu Tim supaya tanggalnya tercatat). Laporan harian **tidak** disimpan di store/localStorage — selalu dibaca langsung dari Supabase.
- Role Supervisor dipilih di Karyawan → Edit → Role (khusus Admin).
- Build + 30 test lolos. QC API dari Node tidak bisa (workspace & laptop tidak bisa menjangkau Supabase), jadi QC per role dijalankan sebagai sesi `authenticated` di DB (ROLLBACK). Data uji bersih.
- **Belum:** belum di-push (sesuai permintaan) — cek dulu di `npm run dev`. Bonus point belum masuk ke perhitungan skor KPI (baru direkap per project). Belum ada notifikasi ke PJ saat laporan masuk.


## SESI 2026-10-23 (lanjutan 2) — Tahap 1: akses per role + halaman Profil (terbaru)

- **Migrasi `0016_role_access_and_profile`** (SUDAH LIVE via MCP): policy baca `projects`, `project_phases`, `man_hours`, `contributions`, `kpi_criteria` → `is_editor()`; `employees_read` → editor atau baris sendiri; `get_kpi_ranking()` hanya editor & hanya role employee; trigger `enforce_kpi_assessee_role` (Admin/HR-PM tidak bisa dinilai); kolom `employees.telepon` (+ CHECK format) & `employees.foto_path`; RPC `update_my_phone`, `set_my_photo`, `get_my_assessment_criteria`, `get_my_assessors`; trigger `guard_employee_photo` (foto hanya diganti pemiliknya); bucket privat `avatars` (2 MB, jpg/png/webp, path `<employee_id>/<file>`, baca pemilik+editor, tulis pemilik).
- **Frontend:** Karyawan hanya melihat menu Dashboard + Profil Saya. Route editor dibungkus `RequireEditor` (redirect ke `/profil`). Menu **Karyawan** juga disembunyikan untuk Karyawan (RLS sekarang hanya mengembalikan barisnya sendiri, jadi daftarnya tidak berguna). Dashboard Karyawan = `EmployeeDashboard` (skor terbaru, kategori, perubahan skor, grafik per periode). Halaman `/profil` (semua role): foto (upload/hapus), data diri read-only, telepon, ganti password (verifikasi password lama dengan login ulang), dan "Riwayat KPI Saya" khusus Karyawan. Dropdown penilaian, ranking & statistik KPI hanya role employee.
- Diuji dulu dalam transaksi ROLLBACK, lalu QC API live per role: **28/28 PASS** (`qc-tahap1.mjs` di scratchpad). Data uji (telepon, foto, file storage, 4 baris audit) sudah dibersihkan.
- `get_advisors`: tidak ada temuan baru selain 4 RPC baru di daftar "authenticated can execute" (disengaja; total 15) + leaked password (paket Pro).
- **Urutan deploy penting:** frontend ini memilih kolom `telepon, foto_path` — migrasi 0016 harus live sebelum frontend di-deploy (sudah).

## SESI 2026-10-23 (lanjutan) — perbaikan keamanan & bug dari laporan QA

- **Migrasi baru `0010`–`0015`** (lihat komentar tiap file): `0010_signup_requests` (akun baru selalu masuk antrean, klaim email butuh keputusan Admin via RPC `approve_signup`/`reject_signup`, role `pending` dihapus), `0011_kpi_privacy_and_assessor` (Karyawan hanya baca KPI sendiri, penilai otomatis via trigger, hapus KPI khusus Admin, unique karyawan+periode, RPC `get_kpi_ranking`), `0012_employee_column_guard` (role/email/auth_user_id & baris Admin hanya bisa diubah Admin), `0013_audit_log_triggers` (audit ditulis trigger DB, immutable, dibaca editor saja, diff KPI per kriteria), `0014_data_constraints` (tanggal project, Done=100%, skor_maks=100), `0015_function_hardening` (revoke EXECUTE dari anon/PUBLIC).
- Diuji di DB production dalam transaksi ROLLBACK: 24 skenario sesuai harapan.
- Edge Function `supabase/functions/delete-auth-user` (hapus akun Auth; hanya Admin, hanya akun tanpa baris employees).
- Tombol **"Reset ke Data Awal" dihapus**: bertentangan dengan audit log yang tidak boleh dihapus, dan menghapus baris employees Admin yang sedang login (tautan akun seed `auth_user_id` null → semua akun terkunci).
- Frontend: audit tidak lagi ditulis browser (`lib/audit.ts` dihapus; `lib/auditRefresh.ts` mengambil ulang riwayat setelah tulisan sukses), antrean persetujuan dengan pilihan tautkan/karyawan baru/tolak + konfirmasi, ranking Karyawan tanpa skor, dashboard pribadi untuk Karyawan, badge "Terlambat" & warna deadline, validasi tanggal project, Done→100%, PIC hanya anggota tim, hapus penilaian (Admin), cegah duplikat periode, skor 1 desimal, badge kategori di semua item, label Aktif/Nonaktif untuk Karyawan, password min 8, terjemahan error Supabase.
- **Status: SUDAH LIVE.** Migrasi 0010–0015 diterapkan via MCP, Edge Function `delete-auth-user` v1 ACTIVE (verify_jwt), commit `6b421ce` ter-deploy (`kpi-43ajsy9rk`, Ready).
- QC API per role setelah live: 42/42 PASS (script di scratchpad sesi, tidak di repo). Baris audit dari data uji QC dihapus manual via SQL.
- `get_advisors` security: peringatan anon SECURITY DEFINER hilang (6 → 0). Sisa: 11 peringatan "authenticated can execute" = disengaja (helper RLS & RPC app; tiap RPC mengecek role di dalamnya), dan "Leaked password protection" (harus dinyalakan user di dashboard).
- **Dashboard Supabase (diatur user 2026-10-23):** Confirm email ON, Site URL = `https://kpi-pro-nu.vercel.app`, Password Requirements diatur (pesan penolakannya diterjemahkan di `supabaseError.ts`).
- **Leaked password protection TIDAK aktif**: fitur paket Pro Supabase, project masih paket gratis. Advisor tetap memberi peringatan ini — wajar selama belum upgrade.
- Belum: uji alur Sign Up sungguhan end-to-end (diuji via SQL rollback saja), cek tampilan UI baru per role di browser.

## SESI 2026-10-23 — QC per role

- **QC end-to-end ke Supabase asli** (login Admin/HR/Karyawan demo, isi data sebagai Admin → cek di Karyawan, uji penolakan RLS): 92/94 lulus; 2 gagal = bug retry, sudah diperbaiki. Data uji `QC-TEST` sudah dibersihkan.
- **Diperbaiki & live** (commit `2698a9c`, deploy `kpi-jay33bsx0-hgv8` READY di https://kpi-pro-nu.vercel.app):
  - Role basi setelah logout→login akun lain di tab yang sama (cache `loadInitialData` dibuang saat `SIGNED_OUT`).
  - Retry antrean ("Coba lagi") pakai `upsert(..., { ignoreDuplicates: true })` — upsert biasa ditolak di `employees`/`audit_log` karena kolom email dicabut dari SELECT (0008), antrean macet & app berhenti memuat data server.
  - Edit karyawan tidak lagi mengirim `auth_user_id` (bisa memutus tautan akun yang baru sign up).
  - Error bobot/progress kosong di form Tahapan, kontribusi dijepit 0–100, tanggal default Man Hour pakai tanggal lokal.
- **Temuan belum dikerjakan (menunggu keputusan user):** tidak ada tombol hapus project/karyawan/penilaian/man hour; sign up publik otomatis dapat akses baca semua KPI; Admin bisa menurunkan role dirinya sendiri (termasuk Admin terakhir); kriteria yang dihapus tampil "Kriteria tidak ditemukan" di penilaian lama; Dashboard menghitung Admin/HR sebagai karyawan; localStorage tetap menyimpan data setelah logout.
- **Email git repo ini diganti** ke `davidchow336@gmail.com` (`git config --local`), email akun Vercel/GitHub user. Commit berikutnya memakai email ini, jadi deploy langsung dari folder proyek seharusnya tidak lagi diblokir "commit author doesn't have permission" (catatan blokir di SESI 2026-10-21 berlaku untuk commit lama ber-email uvers).
- **GitHub sudah terhubung ke Vercel** (`vercel git connect`): setiap push ke `master` otomatis deploy ke production; push ke branch lain = preview. Tidak perlu lagi trik salin folder.
- Deploy dari Claude ditolak auto-mode classifier → user menjalankan sendiri pakai `! cd <folder salinan> && npx vercel@latest deploy --prod --yes`.
- Belum: cek tampilan UI per role lewat browser (butuh user login sendiri di Chrome).

### Lanjutan 2026-10-23 — persetujuan akun & tombol hapus
- **Migrasi `0009_pending_signup_approval.sql` SUDAH dijalankan** ke Supabase (via MCP). Sign Up dengan email yang belum ada di employees → role `pending`; SELECT semua tabel cuma untuk `is_member()` (employee/manager/admin); akun pending hanya bisa membaca baris employees miliknya. Email yang sudah didaftarkan Admin/HR tetap langsung aktif (pencocokan email kini tidak peka huruf besar/kecil).
- App: `RequireAuth` cek role (`current_employee_role`) sebelum memuat data; `pending` / tanpa baris employees → `PendingApprovalScreen` (tombol "Cek lagi" & "Keluar"), data tidak dimuat sama sekali. Admin melihat kartu "Menunggu Persetujuan" di halaman Karyawan (Setujui = jadi Karyawan, Tolak = hapus baris employees). `useEmployees()` mengecualikan akun pending dari dropdown/hitungan.
- Tombol **Hapus project** (Admin & HR) di detail project, **Hapus karyawan** (khusus Admin, tidak bisa hapus diri sendiri) di detail karyawan. Hapus karyawan juga membuangnya dari `member_ids` project.
- Teruji: simulasi akun pending via SQL (0 data terlihat), trigger sign up (orang luar → pending, email terdaftar → role lama), QC per role 97/97.
- Sudah live: commit `c322952`, deploy `kpi-594p7252e` (Ready).
- **Layar loading bertahap** (`LoadingScreen.tsx`): persen + 3 tahap (sesi → hak akses → ambil data x/10, dengan nama bagian terakhir yang selesai) + pesan "koneksi lambat" setelah 8 detik. Kemajuan dari `useLoadProgress` di `bootstrap.ts`.

---

## SESI 2026-10-21 — status sebelumnya

### Selesai & live
- **Migrasi 0008 sudah dijalankan** ke Supabase (`KPI Project`, ref `ifqprxfyfdadkohrslak`) via MCP. Email karyawan/audit disembunyikan dari role Karyawan.
- **Production sudah memakai kode baru** (rebrand "KPI Vista Maritim Indonesia" + email tersembunyi): https://kpi-pro-nu.vercel.app. Deploy terakhir `kpi-8ej2onmes-hgv8` (Ready).
- Aturan izin ditambahkan di `.claude/settings.local.json`: `apply_migration` Supabase dan `Bash(npx vercel*)`.
- Supabase MCP sudah terautentikasi (`/mcp`).

### Catatan penting: deploy diblokir Vercel
- Deploy dari folder ini **Blocked**: "commit author doesn't have permission". Email git (`davidchow336@uvers.ac.id`) tidak terdaftar di akun Vercel `davidchow336-1421`.
- Workaround yang dipakai: salin proyek tanpa `.git`/`node_modules`/`dist` ke folder sementara, lalu `npx vercel@latest deploy --prod --yes` dari sana.
- **Perbaikan permanen (wajib sebelum hubungkan GitHub ke Vercel):** tambahkan `davidchow336@uvers.ac.id` ke Vercel → Account Settings → Emails. Kalau tidak, auto-deploy dari GitHub akan diblokir juga.
- Migrasi lewat MCP tidak tercatat di `list_migrations` untuk 0001–0007 (dulu lewat SQL Editor); 0008 tercatat sebagai `hide_emails_from_employees`.

### Belum dikerjakan / menunggu user
- Tes manual: login Karyawan (`karyawan.demo@company.com`) tidak boleh melihat email; Admin tetap melihat. Belum diuji lewat browser.
- ~~Logo Vista~~ — sudah dipasang 2026-10-23 (PNG transparan `public/logo-vista.png` + versi cerah `logo-vista-light.png` untuk latar gelap, komponen `BrandLogo` prop `variant`): sidebar, header HP, login, sign up, layar menunggu, layar loading, favicon. Dibuat dari JPG 200x200 berlatar putih (latar dibuang otomatis); kalau ada logo resmi resolusi lebih besar, ganti kedua PNG itu.
- Tampilan HP "aneh" (butuh screenshot).
- Hubungkan repo GitHub ke Vercel untuk auto-deploy (setelah email Vercel diperbaiki).
- Supabase → Authentication → URL Configuration: Site URL & Redirect URL = `https://kpi-pro-nu.vercel.app`.
- Jadikan `davidc.vista@gmail.com` Admin setelah sign up + verifikasi: `update public.employees set role = 'admin' where email = 'davidc.vista@gmail.com';`
- Tes alur sign up (user yang submit form), ganti password/hapus akun demo.
- GitHub: repo private `DavidChoww/kpi-vista-maritim-indonesia`, branch `master` (remote `origin`).

---

## SESI 2026-10-20 (riwayat; bagian yang bertentangan sudah digantikan di atas)

### Sudah selesai & live
- **Deploy Vercel (production):** https://kpi-pro-nu.vercel.app (alias lain: `kpi-pro-hgv8.vercel.app`).
  - Project Vercel `kpi-pro`, akun `davidchow336-1421`, team `hgv8`. Terhubung via `.vercel/` (folder ini lokal, jangan dibagikan).
  - Env production sudah diisi: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
  - Deployment Protection **sudah dimatikan** (aplikasi publik). Deploy ulang: `npx vercel@latest deploy --prod --yes`.
  - `vercel.json` (SPA rewrite) dibuat.
  - **Yang ter-deploy = kode SEBELUM perubahan di bagian "Belum diterapkan" di bawah** (masih bernama "KPI Pro").
- **Confirm email di Supabase sudah DINYALAKAN lagi** (oleh user). Bawaan Supabase dibatasi ±2 email/jam & hanya ke anggota tim; untuk pemakaian sungguhan siapkan SMTP sendiri.

### Sudah dikerjakan di kode, BELUM di-commit, BELUM dideploy, migrasi BELUM dijalankan
Semua lolos `npm run build` + 18 test. File berubah: lihat `git status`.

1. **Email karyawan disembunyikan dari role Karyawan** (hanya Admin & HR/PM yang lihat).
   - DB: `supabase/migrations/0008_hide_emails_from_employees.sql` — cabut SELECT kolom `employees.email` & `audit_log.user_email` dari `authenticated`; email hanya lewat RPC `get_employee_emails()` / `get_audit_user_emails()` yang menolak non-editor.
   - App: `bootstrap.ts` (select kolom eksplisit + RPC), `supabaseMappers.ts`, `authStore.ts` (`getCurrentUserEmail` pakai email sesi), `EmployeeCard`, `EmployeeDetailPage`, `AuditLogCard`.
   - ⚠️ **URUTAN WAJIB:** jalankan migrasi 0008 dan deploy kode baru **hampir bersamaan**. Migrasi duluan → versi live lama error (`select *` ditolak). Deploy duluan → versi baru gagal (RPC belum ada) dan jatuh ke mode offline.
   - Setelah itu tes: login Karyawan (`karyawan.demo@company.com`) tidak boleh melihat email; Admin tetap melihat.
   - Catatan: kalau menambah kolom baru di `employees`/`audit_log`, harus `GRANT SELECT (kolom)` ke `authenticated` dan tambahkan ke daftar kolom di `bootstrap.ts`.
2. **Rebrand nama** jadi "KPI Vista Maritim Indonesia" lewat konstanta `src/constants/brand.ts` (judul tab, sidebar, header mobile, login, sign up).

### Belum dikerjakan / menunggu
- **Logo Vista belum dipasang** — butuh file logo dari user (PNG/SVG, idealnya latar transparan). Pasang di sidebar, login, sign up, favicon (`public/` masih kosong). Ikon sementara masih `BarChart3`.
- **Tampilan HP "masih aneh"** — belum diperbaiki karena belum tahu bagian mana. Butuh screenshot dari user, atau user login di `localhost` lalu saya cek lewat frame 390px. Kode sudah memakai grid responsif; nama panjang baru bisa ikut mempengaruhi sidebar/header.
- **Otentikasi Supabase MCP** belum dilakukan — user perlu `/mcp` → pilih "claude.ai Supabase". Dibutuhkan agar migrasi 0008 dan promote admin bisa dijalankan dari sini (atau user jalankan sendiri di SQL Editor).
- **Jadikan `davidc.vista@gmail.com` Admin:** akun harus sign up + verifikasi email dulu, lalu jalankan
  `update public.employees set role = 'admin' where email = 'davidc.vista@gmail.com';`
  (atau Admin lain ubah lewat Karyawan → Edit → Role). Admin untuk bos: caranya sama, pakai email asli bos.
- **Tes alur sign up** (email verifikasi) belum selesai — user yang harus submit form (aturan keamanan browser tool: saya tidak boleh buat akun/ketik password). Rencana email uji: `davidchow336+tes1@uvers.ac.id`. Setelah tes, hapus akun uji di Supabase → Authentication → Users.
- **Supabase → Authentication → URL Configuration:** isi Site URL & Redirect URLs dengan `https://kpi-pro-nu.vercel.app` (kalau tidak, link verifikasi email mengarah ke localhost).
- **Ganti password / hapus akun demo** (password di §5 tercatat di file ini, dan aplikasi sekarang publik).
- ~~Commit perubahan di atas~~ — sudah: commit `68696c0`, sudah di-push.
- **GitHub:** repo private `DavidChoww/kpi-vista-maritim-indonesia` sudah dibuat, branch `master` ter-push (remote `origin`).
- **TODO malam ini: hubungkan repo GitHub ke project Vercel `kpi-pro` supaya auto-deploy** tiap push ke `master` (Vercel → Settings → Git → Connect Git Repository, atau `npx vercel@latest git connect`). Perlu Vercel GitHub App terpasang di akun `DavidChoww`. Perhatian: begitu terhubung, push berikutnya langsung deploy ke production — jadi lakukan setelah migrasi 0008 siap dijalankan (lihat urutan wajib di atas).

### Peringatan sebelum zip / bagikan folder
- **Jangan sertakan** `.env.local` (kredensial Supabase + `VERCEL_OIDC_TOKEN` yang ditambahkan CLI Vercel), `.vercel/`, `node_modules/`, `dist/`.
- Setelah pindah/ekstrak: `npm install`, buat ulang `.env.local` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`), dan `npx vercel@latest login` + `link` kalau mau deploy lagi.
- Dua browser Chrome tersambung ke Claude: "Browser 1" (login Vercel) dan "Browser 2". Pakai `select_browser` untuk memilih.

---

## 1. Apa aplikasi ini

Dashboard KPI karyawan + manajemen project ("KPI Pro" / "Performax"). Spec awal ada di `KPI-PRO-SPEC.md`. React + TypeScript + Vite + Tailwind + shadcn/ui + Zustand + Supabase (Postgres + Auth).

## 2. Status: Fase 0–8 (spec awal) — SELESAI

Semua fase di `KPI-PRO-SPEC.md` §19 sudah dikerjakan dan di-commit (lihat `git log`):

| Commit | Isi |
|---|---|
| `df09c05` → `63cc45e` | Fase 0–7: scaffold, data layer, komponen, semua halaman (Kriteria, Karyawan, KPI, Projects, Dashboard, Ranking) |
| `176be99` | Fix persistensi data (localStorage + Supabase bootstrap online/offline) |
| `f3c7f1d` | Tombol "Reset ke Data Awal" + antrean retry sinkronisasi Supabase |

Definition of Done spec §20 sudah 100% terpenuhi per commit `f3c7f1d`.

## 3. Perubahan besar terakhir — BELUM DI-COMMIT

Request terbaru dari boss: **Man Hour**, **login sungguhan + role Admin/HR-PM/Karyawan**, **hapus fitur Budget total**. Semua sudah dikerjakan & diuji end-to-end di browser, tapi **belum di-commit ke git** (lihat §6).

### 3a. Login & Role-Based Access Control
- Halaman `/login` dan `/signup` baru (`src/features/auth/`), publik (tanpa sidebar).
- Sign up pakai email yang sama dengan data karyawan yang sudah ada → otomatis mewarisi role lama (via trigger Postgres). Email baru → otomatis jadi role `employee` (Karyawan, paling aman).
- 3 role: **Admin** (akses penuh + reset data + ubah role + hapus karyawan), **HR/PM** (dulu "manager", akses penuh kecuali 3 hal khusus Admin itu), **Karyawan** (view-only, semua tombol tambah/edit/hapus disembunyikan di UI *dan* diblokir di database lewat RLS).
- Semua halaman/komponen mutasi (Project, Karyawan, KPI, Kriteria, Man Hour, Kontribusi) sudah digating dengan `usePermissions()` dari `src/data/authStore.ts`.
- Route `/kpi/new` dijaga ganda: tombolnya disembunyikan DAN kalau diakses langsung lewat URL, redirect balik ke `/kpi`.
- Audit log sekarang pakai email user yang benar-benar login (`getCurrentUserEmail()`), bukan konstanta hardcode lagi.

### 3b. Fitur Man Hour (baru)
- Tabel `man_hours` baru + kartu UI di halaman detail project (`ManHourCard.tsx`), menggantikan posisi kartu Budget.
- Cuma Admin/HR-PM yang bisa input; semua role bisa lihat riwayatnya.

### 3c. Fitur Budget — dihapus total (permanen, sesuai konfirmasi boss)
- Tabel `expenses` di-drop dari database Supabase.
- Kolom `budget` & `budget_terpakai` di-drop dari tabel `projects`.
- Semua kode terkait dihapus: `BudgetCard.tsx`, `repositories/expenses.ts`, `constants/categories.ts`, field budget di form/card/mapper/seed.

## 4. Database Supabase — status migrasi

Project: `DavidChoww's Project` (`ifqprxfyfdadkohrslak.supabase.co`). Kredensial ada di `.env.local` (JANGAN dimasukkan ke commit/zip publik).

**7 file migrasi di `supabase/migrations/`, SEMUA SUDAH DIJALANKAN ke database asli:**

| File | Isi | Status |
|---|---|---|
| `0001_init.sql` | Skema awal (8 tabel) | ✅ Sudah jalan (sesi sebelumnya) |
| `0002_rls.sql` | RLS anon-terbuka (sudah digantikan 0006) | ✅ Sudah jalan |
| `0003_man_hours.sql` | Tabel `man_hours` | ✅ Sudah jalan |
| `0004_auth_roles.sql` | `employees.auth_user_id`, role `admin`, trigger auto-link sign up, helper `is_editor()`/`is_admin()` | ✅ Sudah jalan |
| `0005_drop_budget.sql` | Drop tabel `expenses` + kolom budget di `projects` | ✅ Sudah jalan (destruktif, sudah dikonfirmasi boss) |
| `0006_rls_role_based.sql` | RLS baru: baca = siapa saja yang login, tulis = Admin/HR-PM saja | ✅ Sudah jalan |
| `0007_audit_log_entitas.sql` | Fix constraint yang lupa di-update untuk `entitas = 'ManHour'` | ✅ Sudah jalan |

**Setting Supabase Auth yang diubah manual lewat dashboard (bukan lewat file migrasi):**
- "Confirm email" dimatikan (Authentication → Sign In / Providers) — supaya sign up langsung bisa login tanpa email server. Kalau nanti pakai email sungguhan/produksi, pertimbangkan dinyalakan lagi.
- Satu karyawan seed (`rizky@company.com`) di-promote manual jadi `role = 'admin'` lewat SQL Editor, untuk membuka jalan Admin pertama (chicken-and-egg problem: cuma Admin yang boleh membuat Admin lain).

## 5. Akun demo yang sudah dibuat (live di Supabase Auth project ini)

Password semua: **`KpiPro2026!`**

| Role | Email |
|---|---|
| Admin | `rizky@company.com` |
| HR/PM | `dewi@company.com` |
| Karyawan | `karyawan.demo@company.com` |

⚠️ Ini akun sungguhan di project Supabase production Anda. Kalau mau bersih-bersih sebelum serah terima/demo ke orang lain, hapus lewat Authentication → Users, lalu klik "Reset ke Data Awal" (login sebagai Admin) untuk kembalikan data ke seed.

## 6. ⚠️ PENTING — Belum di-commit ke git

Working tree masih "dirty". Kalau di-zip sekarang, semua perubahan Man Hour/Auth/RBAC/hapus-Budget **ikut ter-zip** (karena itu file di disk, bukan cuma di git), tapi **belum ada commit** yang merekamnya. Kalau butuh riwayat git yang rapi atau mau push, jalankan ini dulu:

```
git add -A
git commit -m "feat: login/RBAC, Man Hour, hapus fitur Budget"
```

File yang berubah: 30 file modifikasi, 3 file dihapus (`BudgetCard.tsx`, `repositories/expenses.ts`, `constants/categories.ts`, `constants/currentUser.ts`), 7 file baru + 5 migrasi SQL baru.

## 7. Next steps / yang belum dikerjakan

1. **Commit perubahan ini** (lihat §6) — belum dilakukan atas permintaan, tinggal jalankan kalau mau.
2. **Isi data profil karyawan yang sign up sendiri** — kalau ada karyawan baru sign up dengan email yang tidak match data lama, dia otomatis jadi baris `employees` baru tapi `posisi`/`departemen` masih kosong. Admin perlu buka halaman Karyawan → Edit untuk melengkapi.
3. **Tidak ada halaman "Forgot Password"** — kalau lupa password, satu-satunya jalan reset manual lewat Supabase Dashboard (Authentication → Users → Send password recovery), belum ada tombolnya di UI aplikasi.
4. **Man Hour belum bisa diedit/dihapus** setelah dibuat (sama seperti pola lama fitur Budget/Expense) — kalau salah input, harus tambah entri baru untuk koreksi manual, bukan edit langsung. Bisa jadi peningkatan lanjutan kalau dibutuhkan.
5. **Tidak ada tombol hapus karyawan di UI** — fungsi `deleteEmployee()` sudah ada di repository & sudah dibatasi Admin-only di database (trigger), tapi belum pernah ada tombolnya di halaman manapun sejak awal (bukan regresi dari sesi ini, sudah begitu dari awal).
6. **Bundle JS masih 1 file ~1MB** (belum code-split per rute) — cuma warning performa, bukan bug.
7. **Setelah zip & pindah environment**, pastikan `.env.local` (isi `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`) ikut dipindah atau dibuat ulang — tanpa itu aplikasi tidak akan bisa connect ke Supabase.
8. **Confirm email di Supabase masih OFF** — kalau aplikasi ini nanti dipakai publik/produksi sungguhan (bukan internal tool kecil), pertimbangkan nyalakan lagi + siapkan SMTP provider, supaya sign up tidak bisa dipakai orang sembarangan dengan email siapa saja.

## 8. File referensi penting

- `KPI-PRO-SPEC.md` — spec asli (Fase 0–8).
- `supabase/migrations/*.sql` — riwayat lengkap skema database, urut dari `0001` s.d. `0007`. Kalau setup Supabase project baru dari nol, jalankan semua file ini secara berurutan lewat SQL Editor.
- `.env.local` — kredensial Supabase (jangan commit/share).

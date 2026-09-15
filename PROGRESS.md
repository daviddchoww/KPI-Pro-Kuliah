# KPI Pro (Performax) — Rekap Progress

> Dibuat otomatis di akhir sesi kerja, sebelum terminal ditutup & project di-zip.
> Baca ini dulu kalau lanjut kerja di sesi berikutnya — semua konteks penting ada di sini.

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

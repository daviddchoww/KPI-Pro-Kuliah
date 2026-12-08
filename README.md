# KPI Promax — Performance Command Center

Aplikasi web untuk **manajemen project** dan **penilaian kinerja (KPI) karyawan** dalam satu
dashboard. Pekerjaan karyawan dicatat lewat laporan harian, dikonfirmasi dan dinilai oleh atasan,
lalu nilainya otomatis naik berjenjang menjadi nilai tahapan dan nilai project.

| | |
|---|---|
| **Aplikasi live** | https://kpi-promax.vercel.app |
| **Disusun oleh** | David Chow — _NIM: …_ |
| **Mata kuliah** | _…_ |

---

## Daftar isi

1. [Latar belakang & tujuan](#1-latar-belakang--tujuan)
2. [Mencoba aplikasi](#2-mencoba-aplikasi)
3. [Fitur utama](#3-fitur-utama)
4. [Hak akses per role](#4-hak-akses-per-role)
5. [Logika penilaian](#5-logika-penilaian)
6. [Teknologi](#6-teknologi)
7. [Arsitektur](#7-arsitektur)
8. [Struktur folder](#8-struktur-folder)
9. [Menjalankan secara lokal](#9-menjalankan-secara-lokal)
10. [Menyiapkan database (Supabase)](#10-menyiapkan-database-supabase)
11. [Pengujian](#11-pengujian)
12. [Keamanan](#12-keamanan)

---

## 1. Latar belakang & tujuan

Di banyak tim, progres project dan penilaian karyawan dicatat terpisah: progres di spreadsheet,
penilaian lewat form tahunan. Akibatnya penilaian sering subjektif dan tidak terhubung dengan
pekerjaan nyata. KPI Promax menyatukan keduanya:

- **Project** dipecah menjadi tahapan berbobot, dengan tim dan PIC yang jelas.
- **Karyawan** melapor setiap hari per tahapan; laporan dikonfirmasi dan diberi nilai oleh
  penanggung jawab (PJ).
- **Nilai project dihitung otomatis** dari laporan yang sudah dikonfirmasi, bukan diisi manual.
- **KPI karyawan** dinilai berdasarkan kriteria hardskill & softskill yang bisa dikonfigurasi,
  lalu ditampilkan dalam ranking.

## 2. Mencoba aplikasi

Buka **https://kpi-promax.vercel.app** dan login dengan salah satu akun uji berikut. Tiap akun
mewakili satu role, sehingga perbedaan menu dan hak akses bisa langsung dibandingkan.

| Role | Nama | Email |
|---|---|---|
| Admin | Rizky Pratama | `rizky@company.com` |
| HR / Project Manager | Dewi Kusuma | `dewi@company.com` |
| Supervisor (QC) | Andi Wijaya | `andi@company.com` |
| Karyawan | Budi Santoso | `budi@company.com` |
| Karyawan | Siti Rahayu | `siti@company.com` |

> **Password diberikan terpisah** oleh penyusun (tidak ditulis di repo karena aplikasinya publik).

Saran alur uji singkat:

1. Login sebagai **Budi** → *Laporan Harian* → buat laporan untuk salah satu tahapan project.
2. Login sebagai **Dewi** atau **Andi** → *Konfirmasi Laporan* → konfirmasi laporan Budi dan beri
   nilai 0–100 (+ bonus point opsional).
3. Login sebagai **Dewi** → *Projects* → buka project tersebut: nilai tahapan & nilai project
   sudah berubah otomatis.
4. Login sebagai **Rizky** → *Karyawan* → ubah role seseorang, atau setujui akun baru yang mendaftar.

## 3. Fitur utama

| Modul | Isi |
|---|---|
| **Dashboard** | Ringkasan project, rata-rata skor KPI, top performer, grafik; Karyawan melihat dashboard pribadi |
| **Projects** | CRUD project, tahapan berbobot & progres, tim + riwayat penugasan (tanggal masuk/keluar), man-hour, badge deadline/terlambat |
| **Laporan Harian** | Karyawan melapor per tahapan (pekerjaan, target, PJ); laporan ditolak bisa diperbaiki |
| **Konfirmasi Laporan** | PJ mengonfirmasi/menolak (bisa banyak sekaligus), memberi nilai 0–100 dan bonus 0–30 |
| **Karyawan** | Data karyawan, antrean persetujuan akun baru, pengaturan role |
| **KPI Karyawan** | Form penilaian per periode dengan slider per kriteria; rating berubah real-time |
| **Ranking** | Peringkat karyawan berdasarkan rata-rata skor KPI |
| **Kriteria KPI** | Atur kriteria hardskill/softskill, aktif/nonaktif, urutan |
| **Profil** | Foto, nomor telepon, ganti password, riwayat KPI pribadi |
| **Audit log** | Riwayat perubahan data, dicatat oleh database (tidak bisa diubah/dihapus) |
| **Tampilan** | Mode terang/gelap, responsif (desktop & mobile dengan bottom navigation) |

## 4. Hak akses per role

| Menu | Admin | HR/PM | Supervisor | Karyawan |
|---|:-:|:-:|:-:|:-:|
| Dashboard | ✅ | ✅ | — | ✅ (pribadi) |
| Laporan Harian | ✅ | ✅ | ✅ | ✅ |
| Konfirmasi Laporan | ✅ (semua) | ✅ | ✅ | — |
| Projects, Karyawan, KPI, Ranking, Kriteria | ✅ | ✅ | — | — |
| Ubah role, hapus karyawan, setujui akun | ✅ | — | — | — |
| Profil Saya | ✅ | ✅ | ✅ | ✅ |

Pembatasan ini tidak hanya di tampilan: **setiap aturan juga dijaga di database** (Row Level
Security + trigger), sehingga tidak bisa dilewati dengan memanggil API secara langsung.

## 5. Logika penilaian

**Nilai project (otomatis, berjenjang)**

```
laporan harian ──(dinilai PJ 0–100)──► nilai tahapan ──► nilai project
                                       rata-rata laporan     rata-rata tahapan
                                       terkonfirmasi         yang sudah bernilai
```

- Nilai tahapan dihitung oleh trigger database (`0019_phase_scores.sql`).
- Nilai project dihitung di `src/lib/scoring.ts`; tahapan tanpa nilai tidak ikut dihitung.
- *Completion rate* = progres tahapan tertimbang bobot: `Σ(bobot × progres) / Σ bobot`.

**Skor KPI karyawan**

```
totalScore = Σ nilai kriteria aktif / jumlah kriteria aktif
```

| Skor | Rating |
|---|---|
| 90–100 | Top Performer |
| 70–89 | Average |
| < 70 | Need Improvement |

## 6. Teknologi

| Lapisan | Teknologi |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| UI | Tailwind CSS v4, Radix UI, lucide-react, Recharts |
| State & form | Zustand, react-hook-form + zod, React Router v6 |
| Backend | Supabase (PostgreSQL, Auth, Storage, Edge Functions) |
| Pengujian | Vitest, React Testing Library |
| Hosting | Vercel |

## 7. Arsitektur

```
Browser (React SPA)
  ├─ features/*        halaman per modul
  ├─ data/store.ts     state UI (Zustand, disimpan ke localStorage)
  ├─ data/repositories akses data terpusat
  └─ lib/supabase*     sinkronisasi & auth
          │  HTTPS (supabase-js, kunci publik)
          ▼
Supabase
  ├─ Auth              login, daftar, verifikasi
  ├─ PostgreSQL        tabel + RLS + trigger + RPC   ← semua aturan bisnis & keamanan
  ├─ Storage           foto profil (bucket privat)
  └─ Edge Function     hapus akun (khusus Admin)
```

Saat koneksi ke server terputus, aplikasi tetap bisa dibuka dengan salinan data lokal dan
menampilkan banner offline.

## 8. Struktur folder

```
src/
  components/   ui/ (komponen dasar), layout/ (sidebar, topbar, nav per role), common/
  features/     auth, dashboard, projects, daily-reports, employees, kpi, ranking, criteria, profile
  data/         store, repositories, bootstrap, tipe data, seed
  lib/          scoring, format, deadline, tema, sinkronisasi & error Supabase (+ unit test)
supabase/
  migrations/   0001–0019: skema, RLS, trigger, RPC (dijalankan berurutan)
  demo_data.sql       data contoh (5 karyawan, 8 kriteria, 3 project)
  bootstrap_admin.sql membuat Admin pertama
  test_accounts.sql   akun uji untuk semua role
  qc_roles.sql        uji hak akses 4 role langsung di database
  functions/          Edge Function delete-auth-user
KPI-PRO-SPEC.md       spesifikasi fitur lengkap
PROGRESS.md           catatan pengerjaan per sesi
```

## 9. Menjalankan secara lokal

Prasyarat: Node.js 20+.

```bash
npm install
cp .env.example .env.local   # isi VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY
npm run dev                  # http://localhost:5173
```

| Perintah | Fungsi |
|---|---|
| `npm run build` | Cek tipe TypeScript + build production |
| `npm run test` | Jalankan unit test |
| `npm run lint` | Lint dengan oxlint |

## 10. Menyiapkan database (Supabase)

1. Buat project baru di Supabase, isi `.env.local` dari *Project Settings → API*.
2. Di **SQL Editor**, jalankan `supabase/migrations/0001` sampai `0019` **berurutan**.
3. (Opsional) Jalankan `supabase/demo_data.sql` untuk data contoh.
4. Daftar lewat aplikasi, ganti email di `supabase/bootstrap_admin.sql`, jalankan → akun itu
   menjadi Admin.
5. (Opsional) `supabase/test_accounts.sql` untuk akun uji semua role (ganti dulu placeholder
   password di dalamnya).
6. Deploy Edge Function `supabase/functions/delete-auth-user`.
7. *Authentication → URL Configuration*: isi Site URL dengan domain aplikasi.

Deploy ke Vercel: set `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` di environment
variables, lalu `npx vercel@latest deploy --prod` (rewrite SPA sudah ada di `vercel.json`).

## 11. Pengujian

- **Unit test** (`npm run test`): 50 test di 8 file — logika skor, format, deadline, laporan
  harian, tema, dan terjemahan error Supabase.
- **Uji hak akses database** (`supabase/qc_roles.sql`): mensimulasikan login keempat role dan
  memastikan setiap izin/penolakan sesuai aturan; semua perubahan di-rollback.
- **Uji manual** lewat akun uji di aplikasi live (lihat [bagian 2](#2-mencoba-aplikasi)).

## 12. Keamanan

- Row Level Security di semua tabel; karyawan hanya bisa melihat KPI miliknya sendiri.
- Email karyawan hanya terlihat oleh Admin dan HR/PM.
- Akun baru masuk antrean dan baru aktif setelah disetujui Admin.
- Role, email, dan tautan akun hanya bisa diubah Admin (dijaga trigger database).
- Audit log ditulis oleh trigger database dan tidak bisa diubah atau dihapus dari aplikasi.
- Kunci rahasia (`service_role`) tidak pernah ada di frontend; hanya dipakai di Edge Function.

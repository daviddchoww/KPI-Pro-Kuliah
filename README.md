# KPI Pro (Performax)

Aplikasi dashboard manajemen project + penilaian performa karyawan.
Spesifikasi lengkap ada di [`KPI-PRO-SPEC.md`](./KPI-PRO-SPEC.md).

Stack: Vite · React 18 + TypeScript · Tailwind CSS · shadcn/ui · React Router v6 ·
Zustand (persist ke localStorage) · react-hook-form + zod · Recharts · date-fns ·
Vitest + React Testing Library · Supabase (PostgreSQL).

## Menjalankan

```bash
npm install
npm run dev          # http://localhost:5173
```

Perintah lain: `npm run build`, `npm run test`, `npm run lint`.

## Menyiapkan database

Aplikasi tetap jalan tanpa Supabase — datanya disimpan di localStorage browser
dan sebuah banner kuning memberi tahu bahwa perubahan belum tersinkron. Untuk
persistensi lintas perangkat, siapkan Supabase:

1. Salin `.env.example` menjadi `.env.local`, isi `VITE_SUPABASE_URL` dan
   `VITE_SUPABASE_ANON_KEY` dari Project Settings → API.
2. Buka **SQL Editor** di Supabase Dashboard, lalu jalankan berurutan:
   - `supabase/migrations/0001_init.sql` — 8 tabel, index, dan foreign key.
   - `supabase/migrations/0002_rls.sql` — Row Level Security.
3. Jalankan ulang aplikasi. Kalau tabel `employees` masih kosong, seed data
   otomatis diunggah pada pemuatan pertama (lihat `src/data/bootstrap.ts`).

> ⚠️ **Keamanan.** Aplikasi ini belum punya autentikasi: browser memanggil
> Supabase memakai anon key yang ikut ter-bundle di JavaScript publik, dan
> policy di `0002_rls.sql` memberi akses baca-tulis penuh ke `anon`. Selama
> login belum ada, jangan simpan data sensitif di project Supabase ini.

## Arsitektur data

Semua akses data lewat lapisan repository di `src/data/repositories/*`.
Komponen tidak pernah menyentuh store atau Supabase secara langsung.

Alurnya: Zustand (`src/data/store.ts`) adalah sumber data untuk seluruh UI dan
di-persist ke localStorage. Saat aplikasi dimuat, `src/data/bootstrap.ts`
mencoba menarik data dari Supabase; kalau gagal, salinan localStorage yang
dipakai dan `syncStatus` di store diset `offline`. Setiap operasi tulis
diterapkan ke store lebih dulu, lalu dikirim ke Supabase secara fire-and-forget
oleh `src/lib/supabaseSync.ts` — kegagalannya dilaporkan lewat banner, bukan
cuma ke console.

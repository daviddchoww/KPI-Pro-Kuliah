# KPI Promax

Versi redesign dari **KPI Vista Maritim Indonesia (V0.1)**: dashboard manajemen
project, penilaian KPI karyawan, dan laporan harian, dengan UI/UX baru
"Maritime Command". Fitur, aturan role, dan skema database **identik** dengan
V0.1; yang berubah hanya tampilan. Backend-nya terpisah (Supabase & Vercel
project sendiri).

- Spec desain: [`docs/superpowers/specs/2026-11-25-kpi-promax-design.md`](docs/superpowers/specs/2026-11-25-kpi-promax-design.md)
- Rencana implementasi: [`docs/superpowers/plans/2026-11-25-kpi-promax-redesign.md`](docs/superpowers/plans/2026-11-25-kpi-promax-redesign.md)
- Spesifikasi fitur asli: [`KPI-PRO-SPEC.md`](./KPI-PRO-SPEC.md)

Stack: Vite · React 18 + TypeScript · Tailwind CSS v4 · Radix · cva · React Router v6 ·
Zustand · react-hook-form + zod · Recharts · date-fns · Vitest + RTL · Supabase.

## Design system

Semua warna adalah token semantik di `src/index.css` (`:root` = terang, `.dark` = gelap):
navy `--sidebar`, teal laut `--primary`, amber `--accent`, plus token status/role/rating.
Komponen tidak boleh memakai hex atau palet Tailwind mentah (pengecualian yang
disengaja: warna inisial `Avatar` dan scrim overlay dialog).

| Bagian | File |
|---|---|
| Token, dark mode, animasi | `src/index.css`, skrip tema awal di `index.html` |
| Tema (terang/gelap/sistem) | `src/lib/theme.ts`, `components/layout/ThemeToggle.tsx` |
| Primitive | `src/components/ui/` — `button`, `button-variants`, `field`, `card`, `badge`, `skeleton`, `dialog`, `switch`, `password-input` |
| Layout | `components/layout/` — `Sidebar`, `Topbar`, `BottomNav` (mobile), `AuthShell`, `nav.ts` (menu per role) |
| Chart | `components/common/chartTheme.ts`; animasi dimatikan bila `prefers-reduced-motion` |

Font Plus Jakarta Sans dibundel lewat `@fontsource-variable` (tanpa CDN).
Halaman di-lazy-load per route (`src/App.tsx`).

## Menjalankan

```bash
npm install
npm run dev          # http://localhost:5173
```

Perintah lain: `npm run build`, `npm run test`, `npm run lint`.

Saat `npm run dev`, store dibuka ke `window.__kpiQa` (lihat `src/main.tsx`) untuk
QA visual; blok ini otomatis dibuang dari build production.

## Menyiapkan backend baru (Supabase)

1. Buat project baru di Supabase. Salin `.env.example` → `.env.local`, isi
   `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (Project Settings → API).
2. **SQL Editor** → jalankan `supabase/migrations/0001` s.d. `0019` berurutan
   (`0018` wajib di project Supabase baru: memberi hak tabel yang dulu otomatis).
3. (Opsional) jalankan `supabase/demo_data.sql` — data demo yang sama dengan `seed.ts`.
4. Buka aplikasi → **Daftar** dengan email Anda → ganti email di
   `supabase/bootstrap_admin.sql` → jalankan di SQL Editor → login sebagai Admin.
5. Edge Function `supabase/functions/delete-auth-user` (dipakai saat Admin menghapus
   akun): deploy lewat Dashboard → Edge Functions, atau `supabase functions deploy delete-auth-user`.
6. (Opsional) `supabase/qc_roles.sql` — uji hak akses 4 role (Admin, HR/PM, Supervisor,
   Karyawan); hasilnya muncul sebagai pesan error berisi laporan dan semua perubahan dibatalkan.
7. Authentication → URL Configuration: Site URL & Redirect URL = domain Vercel KPI Promax.
   Authentication → Sign In / Providers: atur "Confirm email" sesuai kebutuhan.

## Deploy (Vercel)

Project Vercel terpisah dari V0.1. Set environment variable `VITE_SUPABASE_URL` dan
`VITE_SUPABASE_ANON_KEY` (Production) di Vercel, lalu dari folder ini:

```bash
npx vercel@latest deploy --prod
```

`vercel.json` sudah berisi rewrite SPA.

## Nilai project otomatis

Laporan harian dinilai PJ (0–100) saat dikonfirmasi → nilai tahapan = rata-rata laporan
terkonfirmasi (trigger `0019`) → nilai project = rata-rata biasa tahapan yang sudah bernilai
(`src/lib/scoring.ts`). Completion Rate = progress tahapan tertimbang bobot. Tidak ada input
nilai manual di project. KPI karyawan terpisah.

## Arsitektur data

Tidak berubah dari V0.1. Semua akses data lewat `src/data/repositories/*`; Zustand
(`src/data/store.ts`) jadi sumber data UI dan di-persist ke localStorage;
`src/data/bootstrap.ts` menarik data dari Supabase (offline → salinan lokal +
banner); tulisan dikirim fire-and-forget oleh `src/lib/supabaseSync.ts`. Keamanan
dijaga RLS + trigger di `supabase/migrations/` (lihat `PROGRESS.md`).

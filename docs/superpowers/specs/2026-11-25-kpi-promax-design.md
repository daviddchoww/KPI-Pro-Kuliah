# KPI Promax — Design Spec

Tanggal: 2026-11-25 · Basis: clone `KPI V0.1` (commit `d867dff`) via `git clone` lokal.

## 1. Tujuan

KPI Promax adalah versi baru KPI Vista Maritim Indonesia dengan **redesign UI/UX total**,
**fitur dan logika bisnis identik** dengan V0.1, berjalan di **backend terpisah**
(Supabase project baru + Vercel project baru). Sumber pedoman desain: skill UI/UX Pro Max
(palet *Analytics Dashboard* / *GIS Dashboard*, font pairing *Friendly SaaS*, gaya
*Data-Dense + Minimalism*, aturan prioritas 1–10 dan pre-delivery checklist `pro-rules.md`).

Kriteria sukses:
- Semua route & alur per role (Admin, HR/PM, Supervisor, Karyawan) bekerja sama persis seperti V0.1.
- Seluruh halaman memakai design system baru; tidak ada warna hex mentah di komponen.
- Lolos: `npm run build`, `npm run lint`, `npm run test` (30 test lama + test baru).
- Lolos cek visual 375 / 768 / 1440 px, mode terang & gelap; kontras teks ≥ 4.5:1.

## 2. Di luar cakupan

- Tidak ada fitur baru (command palette, notifikasi, export, dll.).
- Tidak mengubah skema DB, RLS, trigger, RPC, maupun `src/lib/*`, `src/data/*`
  (kecuali `src/constants/brand.ts` untuk nama aplikasi).
- Tidak memindahkan data dari Supabase V0.1.

## 3. Fondasi & backend

- `APP_NAME = 'KPI Promax'`; subjudul "Vista Maritim Indonesia"; logo `public/logo-vista*.png` tetap.
- `package.json` name → `kpi-promax`.
- Supabase project baru dibuat oleh user. Migrasi `supabase/migrations/0001`–`0017` dijalankan
  berurutan; Edge Function `delete-auth-user` di-deploy. `.env.local` baru berisi URL & anon key
  project baru — **tidak boleh** memakai kredensial V0.1.
- Admin pertama dibuat ulang (daftar → set role `admin` via SQL), langkahnya ditulis di README.
- Vercel project baru; Site URL Supabase diarahkan ke domain Vercel baru.

## 4. Design system "Maritime Command"

### 4.1 Warna (token semantik di `src/index.css`)

| Token | Terang | Gelap |
|---|---|---|
| `--background` | `#F6F8FB` | `#0A1222` |
| `--foreground` | `#0F172A` | `#E6EDF7` |
| `--card` / `--surface` | `#FFFFFF` | `#111C30` |
| `--muted` | `#EEF2F7` | `#18243A` |
| `--muted-foreground` | `#475569` | `#9AA8BD` |
| `--border` / `--input` | `#DDE3EC` | `#24324A` |
| `--primary` (teal laut) | `#0F766E` | `#2DD4BF` |
| `--primary-foreground` | `#FFFFFF` | `#042F2E` |
| `--accent` (amber) | `#B45309` | `#FBBF24` |
| `--destructive` | `#DC2626` | `#F87171` |
| `--warning` | `#B45309` | `#FBBF24` |
| `--success` | `#15803D` | `#4ADE80` |
| `--ring` | `#0F766E` | `#2DD4BF` |
| `--sidebar` | `#0B1B33` | `#070E1B` |
| `--sidebar-foreground` | `#E6EDF7` | `#E6EDF7` |
| `--sidebar-active` | `#0F766E` | `#14B8A6` |

Token status/role/rating V0.1 (`--status-*`, `--role-*`, `--rating-*`, `--deadline`) dipertahankan
namanya, nilainya disesuaikan agar kontras di kedua mode. Badge selalu menampilkan teks label
(warna tidak pernah satu-satunya penanda). Semua pasangan teks/latar diverifikasi ≥ 4.5:1
(teks besar/ikon ≥ 3:1) saat implementasi.

### 4.2 Tipografi
- Plus Jakarta Sans (variable) via `@fontsource-variable/plus-jakarta-sans` (offline, tanpa CDN).
- Body 16px / line-height 1.5; skala: 12 (caption, minimum), 14, 16, 18, 20, 24, 30, 36.
- Angka metrik memakai `tabular-nums`.

### 4.3 Bentuk, spasi, gerak
- Skala spasi dashboard: 8 / 12 / 16 / 24 / 32 px. Radius `--radius: 0.75rem`.
- Bayangan lembut dua tingkat (`--shadow-sm`, `--shadow-md`), di mode gelap diganti border.
- Transisi 150 ms (hover/press), 200–250 ms (dialog, drawer, tab); hanya `transform`/`opacity`.
  Semua animasi non-esensial dimatikan di `prefers-reduced-motion: reduce`.

### 4.4 Tema
- Dark mode berbasis class `.dark` di `<html>`. Default mengikuti `prefers-color-scheme`;
  pilihan user (`light` / `dark` / `system`) disimpan di localStorage (dibungkus try/catch).
- Skrip kecil inline di `index.html` menerapkan class sebelum render (tanpa kedip).
- Modul: `src/lib/theme.ts` (baca/tulis/terapkan preferensi) + hook `useTheme` +
  komponen `ThemeToggle`.

## 5. Komponen

### 5.1 Primitive baru `src/components/ui/` (cva + tailwind-merge)
`button`, `card`, `badge`, `input`, `textarea`, `select` (native, distyle), `label`, `tabs`,
`skeleton`, `tooltip` (CSS/`title` + aria), `table`, `dialog` & `switch` (Radix, distyle ulang).

Aturan: target sentuh ≥ 44px pada kontrol utama, fokus ring `ring-2 ring-ring` selalu terlihat,
tombol ikon wajib `aria-label`, state disabled & loading eksplisit.

### 5.2 Komponen `src/components/common/`
Ditulis ulang di atas primitive, API props dipertahankan agar halaman tidak perlu logika baru:
StatCard (ikon + nilai + delta + sparkline opsional), DataCard, GaugeChart, ProgressBar,
StatusBadge, RoleBadge, RatingBadge, OverdueBadge, Avatar, SearchInput, ScoreSlider,
EmptyState (ilustrasi ikon + aksi), ConfirmDialog, AuditLogCard, BrandLogo.

### 5.3 Layout `src/components/layout/`
- **Sidebar** navy, bisa diciutkan ke mode ikon (≥ 1024px, preferensi disimpan); 768–1023px
  default ciut; < 768px disembunyikan.
- **Mobile**: drawer (Radix Dialog) dari tombol menu + **bottom nav** maks. 5 item sesuai role.
- **Topbar**: judul halaman/breadcrumb, ThemeToggle, avatar → Profil, Keluar.
- PageHeader, LoadingScreen (skeleton layout), SyncStatusBanner, PendingApprovalScreen distyle ulang.
- Menu per role sama persis dengan V0.1.

## 6. Halaman

| Halaman | Arah desain |
|---|---|
| Login / SignUp | Split layout: panel navy berlogo + pola gelombang SVG halus; form kanan, label terlihat, error di bawah field |
| Dashboard (editor) | Bento grid: skor rata-rata tim + sparkline, project aktif, terlambat, top 3 ranking, deadline terdekat, grafik distribusi |
| Dashboard Karyawan | Hero skor terbaru + kategori + delta, grafik per periode, ringkasan laporan harian |
| Projects list/detail | Kartu dengan status & progress, filter chip; detail ber-tab (Ringkasan, Tahapan, Tim & Penugasan, Laporan Harian, Man-hour) |
| KPI list/form/detail | Tabel responsif (kartu di mobile); form bertahap per kriteria dengan slider & total live |
| Ranking | Podium top 3 + tabel |
| Karyawan list/detail | Grid kartu + pencarian; antrean persetujuan disorot |
| Kriteria | Tabel + dialog form |
| Laporan Harian / Konfirmasi | Form ringkas per tahapan; daftar dengan seleksi massal & bar aksi lengket |
| Profil | Kartu foto, data diri, telepon, ganti password, riwayat KPI |
| 404 | Ilustrasi + kembali ke Dashboard |

Data loading memakai Skeleton; grafik Recharts memakai warna dari token, tooltip & legenda
selalu ada, palet aman untuk buta warna.

## 7. Error handling

Tidak berubah secara logika: pesan dari `supabaseError.ts` ditampilkan di dekat field/aksi;
SyncStatusBanner tetap jadi kanal kegagalan sinkronisasi. Yang berubah hanya tampilan
(alert inline ber-ikon + teks, bukan warna saja).

## 8. Pengujian

- 30 test lama tetap lolos tanpa diubah perilakunya (selector teks boleh disesuaikan bila label UI berubah).
- Test baru: `theme.ts` (default system, simpan/baca, fallback saat storage error), ThemeToggle,
  Button (variant, disabled, loading), navigasi per role di Sidebar/bottom nav.
- `npm run build` + `npm run lint` bersih.
- Cek visual di browser: 375 / 768 / 1440 px × terang/gelap untuk Login, Dashboard, satu halaman
  daftar, satu detail, satu form; lalu pre-delivery checklist UI/UX Pro Max.

## 9. Urutan kerja (garis besar, detail di implementation plan)

1. Fondasi: rename, font, token & tema, primitive UI.
2. Layout: Sidebar, Topbar, mobile drawer + bottom nav.
3. Komponen common.
4. Halaman (Auth → Dashboard → Projects → KPI → Ranking → Karyawan → Kriteria → Laporan → Profil → 404).
5. QA visual + checklist.
6. Backend baru (Supabase + Vercel) — butuh tindakan user membuat project.

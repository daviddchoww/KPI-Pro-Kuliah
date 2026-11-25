# KPI Promax Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign total UI KPI Promax ke design system "Maritime Command" (spec `docs/superpowers/specs/2026-11-25-kpi-promax-design.md`) tanpa mengubah logika bisnis.

**Architecture:** Token-first. Hampir semua komponen V0.1 sudah memakai token semantik (`bg-surface`, `text-foreground`, `border-border`), jadi lapisan token + dark mode di `src/index.css` mengubah seluruh app sekaligus. Di atasnya: primitive `src/components/ui/*` (cva), codemod untuk mengganti string class tombol/input yang berulang (37 input, ±20 tombol) dengan konstanta primitive, lalu layout baru (sidebar, topbar, bottom nav) dan polesan per halaman.

**Tech Stack:** Vite 8, React 18, TypeScript, Tailwind v4 (`@theme inline`), cva + tailwind-merge, Radix Dialog/Switch, Recharts 3, lucide-react, Vitest + RTL, `@fontsource-variable/plus-jakarta-sans`.

**Catatan skala:** ±7.000 baris UI. Task fondasi berisi kode lengkap; task halaman berisi aturan transformasi yang tepat + file yang disentuh, karena isinya mengikuti struktur JSX yang sudah ada dan tidak mengubah perilaku.

---

## File map

| File | Tanggung jawab |
|---|---|
| `src/lib/theme.ts` (baru) | Baca/tulis/terapkan preferensi tema (`light`/`dark`/`system`) |
| `src/lib/theme.test.ts` (baru) | Test unit tema |
| `src/components/layout/ThemeToggle.tsx` (baru) | Tombol siklus tema |
| `src/components/ui/button.tsx` (baru) | `buttonVariants` + `Button` |
| `src/components/ui/button.test.tsx` (baru) | Test Button |
| `src/components/ui/field.ts` (baru) | `inputClass`, `readonlyInputClass`, `labelClass` |
| `src/components/ui/card.tsx`, `skeleton.tsx` (baru) | Primitive kartu & skeleton |
| `src/components/layout/nav.ts` (baru) | Daftar menu + filter role (dipakai Sidebar & BottomNav) |
| `src/components/layout/nav.test.ts` (baru) | Test filter role |
| `src/components/layout/Topbar.tsx`, `BottomNav.tsx` (baru) | Header desktop/mobile & navigasi bawah |
| `src/index.css`, `index.html`, `src/main.tsx` | Token, font, skrip tema awal |
| `src/constants/brand.ts`, `package.json` | Rename |
| `src/components/common/*`, `src/components/layout/*`, `src/features/**` | Restyle |

---

### Task 1: Rename & font

**Files:** Modify `src/constants/brand.ts`, `index.html`, `package.json`, `src/main.tsx`

- [ ] `npm i @fontsource-variable/plus-jakarta-sans`
- [ ] `brand.ts`: `export const APP_NAME = 'KPI Promax'` + `export const COMPANY_NAME = 'Vista Maritim Indonesia'`
- [ ] `package.json` `"name": "kpi-promax"`; `index.html` `lang="id"`, `<title>KPI Promax</title>`, `<meta name="theme-color" content="#0B1B33">`
- [ ] `main.tsx`: `import '@fontsource-variable/plus-jakarta-sans'` sebelum `./index.css`
- [ ] Commit `chore: rename ke KPI Promax + font Plus Jakarta Sans`

### Task 2: Modul tema (TDD)

**Files:** Create `src/lib/theme.ts`, `src/lib/theme.test.ts`

- [ ] Tulis test:

```ts
import { afterEach, describe, expect, it, vi } from 'vitest'
import { THEME_KEY, applyTheme, getStoredTheme, resolveTheme, setStoredTheme } from './theme'

afterEach(() => { localStorage.clear(); document.documentElement.className = '' })

describe('theme', () => {
  it('default system bila belum disimpan', () => { expect(getStoredTheme()).toBe('system') })
  it('menyimpan & membaca pilihan', () => { setStoredTheme('dark'); expect(localStorage.getItem(THEME_KEY)).toBe('dark'); expect(getStoredTheme()).toBe('dark') })
  it('nilai tak dikenal → system', () => { localStorage.setItem(THEME_KEY, 'ungu'); expect(getStoredTheme()).toBe('system') })
  it('storage error → system, tidak melempar', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    expect(getStoredTheme()).toBe('system'); spy.mockRestore()
  })
  it('resolve system mengikuti media query', () => { expect(resolveTheme('system', true)).toBe('dark'); expect(resolveTheme('system', false)).toBe('light'); expect(resolveTheme('light', true)).toBe('light') })
  it('applyTheme memasang class dark', () => { applyTheme('dark'); expect(document.documentElement.classList.contains('dark')).toBe(true); applyTheme('light'); expect(document.documentElement.classList.contains('dark')).toBe(false) })
})
```

- [ ] `npx vitest run src/lib/theme.test.ts` → FAIL (modul belum ada)
- [ ] Implementasi `theme.ts` (export `Theme`, `THEME_KEY = 'kpi-promax:theme'`, `getStoredTheme`, `setStoredTheme`, `prefersDark`, `resolveTheme`, `applyTheme`, `useTheme` dengan listener `matchMedia` saat `system`); semua akses storage dalam try/catch
- [ ] Test PASS; commit `feat: modul tema terang/gelap/sistem`

### Task 3: Token Maritime Command + dark mode

**Files:** Modify `src/index.css`, `index.html`

- [ ] Ganti nilai `:root` sesuai tabel spec §4.1; tambahkan blok `.dark { ... }` dengan nilai gelap; `@custom-variant dark (&:where(.dark, .dark *));`
- [ ] Token baru: `--success`, `--success-foreground`, `--accent` amber, `--sidebar-active`, `--sidebar-muted`, `--shadow-sm`, `--shadow-md`, `--radius: 0.75rem`; daftarkan di `@theme inline` (`--color-success`, `--color-sidebar-active`, `--color-sidebar-muted`, `--shadow-card`, `--font-sans: 'Plus Jakarta Sans Variable', ui-sans-serif, system-ui, sans-serif`)
- [ ] Base: `body` font-sans, `font-feature-settings`, `-webkit-font-smoothing`; `:focus-visible` outline ring; `::selection`; `color-scheme` per mode; utilitas `.tabular` → `font-variant-numeric: tabular-nums`; animasi `fade-up` (opacity+translateY, 250ms) dimatikan di reduced-motion
- [ ] `index.html` skrip inline sebelum bundle: baca `kpi-promax:theme`, set class `dark` bila perlu (try/catch)
- [ ] `npm run build` PASS; commit `feat: token Maritime Command + dark mode`

### Task 4: Primitive UI (TDD untuk Button)

**Files:** Create `src/components/ui/button.tsx`, `button.test.tsx`, `field.ts`, `card.tsx`, `skeleton.tsx`; restyle `dialog.tsx`, `switch.tsx`

- [ ] Test Button: render variant default memiliki class `bg-primary`; `loading` → `disabled` + `aria-busy="true"`; `variant="outline"` memiliki `border-border`
- [ ] Implementasi `buttonVariants` (variant: `primary|outline|ghost|destructive|subtle`, size: `sm|md|lg|icon`; md = `h-10`, lg/icon = `h-11` ≥ 44px; `active:scale-[0.98]`, `transition-[background-color,box-shadow,transform] duration-150`)
- [ ] `field.ts`: `inputClass = 'mt-1 h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground shadow-xs transition-colors placeholder:text-muted-foreground hover:border-foreground/25 focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60 read-only:bg-muted read-only:text-muted-foreground'` (textarea memakai varian tanpa `h-10`), `readonlyInputClass`
- [ ] Dialog: overlay `bg-slate-950/60 backdrop-blur-sm`, konten `rounded-2xl border shadow-xl`, animasi masuk `data-[state=open]:animate-fade-up`, tombol tutup X ber-`aria-label`
- [ ] Test PASS; commit `feat: primitive UI (button, field, card, skeleton)`

### Task 5: Codemod tombol & input

**Files:** Create `C:\...\scratchpad\codemod.mjs` (di luar repo); Modify `src/features/**`, `src/components/**`

- [ ] Script Node: untuk tiap `.tsx`, ganti literal className yang persis sama dengan string input V0.1 (`mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring` dan varian `read-only:`) → `className={inputClass}`; string tombol primary/outline yang terdaftar → `className={cn(buttonVariants({ variant }), '<sisa class layout: w-full / mt-4 / shrink-0>')}`; tambahkan import yang hilang
- [ ] Ganti sisa input yang tidak cocok persis secara manual (grep `focus:ring-ring`)
- [ ] `npm run build` & `npm run lint` PASS; commit `refactor: pakai primitive button/input di semua halaman`

### Task 6: Navigasi & layout (TDD untuk filter menu)

**Files:** Create `nav.ts`, `nav.test.ts`, `Topbar.tsx`, `BottomNav.tsx`, `ThemeToggle.tsx`; Modify `Sidebar.tsx`, `AppLayout.tsx`, `PageHeader.tsx`

- [ ] Test `visibleNav(perms)`: Karyawan → Dashboard, Laporan Harian, Profil; Supervisor → Laporan, Konfirmasi, Profil (tanpa Dashboard); editor → semua 9
- [ ] `nav.ts` memindahkan `navItems` dari Sidebar + `bottomNavFor(perms)` (maks 5: 4 item prioritas + "Menu" pembuka drawer)
- [ ] Sidebar: navy, grup menu ("Utama", "Kelola"), item aktif = latar `sidebar-active/15` + bar kiri teal + teks putih, tooltip saat ciut, logo + `APP_NAME` + `COMPANY_NAME`, kartu user di bawah
- [ ] Topbar (sticky, `backdrop-blur`): tombol menu (mobile), judul halaman dari route, ThemeToggle, avatar → `/profil`
- [ ] BottomNav `md:hidden`, `pb-[env(safe-area-inset-bottom)]`, tinggi 64px, ikon+label; main diberi `pb-24 md:pb-8`
- [ ] PageHeader: eyebrow opsional, judul `text-2xl sm:text-3xl font-bold tracking-tight`, animasi `fade-up`
- [ ] Test PASS, build PASS; commit `feat: layout baru (sidebar, topbar, bottom nav, toggle tema)`

### Task 7: Komponen common

**Files:** Modify semua `src/components/common/*.tsx`, `LoadingScreen.tsx`, `SyncStatusBanner.tsx`, `PendingApprovalScreen.tsx`

- [ ] DataCard/StatCard pakai `Card` (`rounded-2xl border bg-card shadow-card`); StatCard: prop `tone?: 'primary'|'accent'|'success'|'info'|'danger'` menggantikan `iconClassName` mentah (tetap didukung), angka `tabular text-3xl`
- [ ] Badge (status/role/rating/overdue): `rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset` + titik warna di depan label
- [ ] GaugeChart, ProgressBar (gradient teal, `role="progressbar"` + aria-valuenow), EmptyState (ikon dalam lingkaran + teks + aksi), Avatar ring, SearchInput (ikon + clear button), ScoreSlider (accent-primary), ConfirmDialog (Button)
- [ ] LoadingScreen: pertahankan kapal & ombak, warna dari token sidebar; SyncStatusBanner: alert ber-ikon
- [ ] Build PASS; commit `feat: restyle komponen common`

### Task 8: Halaman Auth

**Files:** `LoginPage.tsx`, `SignUpPage.tsx`

- [ ] Layout split `lg:grid-cols-2`: panel kiri navy (logo, `APP_NAME`, tagline, SVG gelombang dekoratif `aria-hidden`), kanan form max-w-sm; mobile hanya form + logo
- [ ] Error inline di bawah field (logika tetap), tombol `Button size="lg" loading`
- [ ] Commit `feat: redesign login & daftar`

### Task 9: Dashboard

**Files:** `DashboardPage.tsx`, `EmployeeDashboard.tsx`

- [ ] Editor: sapaan + tanggal; bento grid `lg:grid-cols-12`: kartu skor rata-rata (gauge, col-span-4), 4 StatCard tone (col-span-8, grid 2×2), distribusi status (bar chart horizontal dengan label nilai, col-span-7), project terbaru (col-span-5); ganti `iconClassName` mentah dengan `tone`
- [ ] Karyawan: hero skor (latar navy gradient, angka besar, delta naik/turun dengan ikon + teks), grafik area per periode warna `var(--primary)`
- [ ] Recharts: tooltip bergaya kartu, warna dari token, `aria-label` di container
- [ ] Commit `feat: dashboard bento`

### Task 10: Projects

**Files:** `ProjectListPage.tsx`, `ProjectCard.tsx`, `ProjectDetailPage.tsx`, `PhasesCard.tsx`, `TeamCard.tsx`, `ManHourCard.tsx`, `DailyReportsCard.tsx`, `ProjectFormDialog.tsx`

- [ ] List: filter status sebagai chip `role="radiogroup"` (bila filter ada) / search; kartu dengan header status, progress, deadline, avatar tim; hover lift `-translate-y-0.5`
- [ ] Detail: header ringkasan (status, progress besar, deadline, PIC), kartu-kartu dalam grid 2 kolom di `xl`
- [ ] Commit `feat: redesign projects`

### Task 11: KPI, Ranking, Karyawan, Kriteria

**Files:** `features/kpi/*`, `features/ranking/RankingPage.tsx`, `features/employees/*`, `features/criteria/*`

- [ ] KPI list: tabel dengan header lengket, baris hover, kartu di mobile; form: kriteria dalam kartu, total skor live di panel lengket
- [ ] Ranking: podium 3 teratas (emas/perak/perunggu dari token `--rating-top` & tambahan `--medal-*`) + tabel
- [ ] Karyawan: grid kartu; antrean persetujuan memakai token `warning`, bukan `amber-*` mentah
- [ ] Kriteria: tabel + dialog
- [ ] Commit `feat: redesign KPI, ranking, karyawan, kriteria`

### Task 12: Laporan Harian, Konfirmasi, Profil, 404

**Files:** `features/daily-reports/*`, `features/profile/*`, `features/not-found/NotFoundPage.tsx`

- [ ] Konfirmasi: bar aksi massal lengket di bawah (`sticky bottom-20 md:bottom-4`) saat ada yang dipilih
- [ ] Profil: kartu identitas dengan banner navy; `text-emerald-600` → `text-success`
- [ ] 404: ikon kompas + tombol ke Dashboard
- [ ] Commit `feat: redesign laporan, profil, 404`

### Task 13: QA

- [ ] `grep -rEn "(bg|text|border)-(slate|gray|blue|red|green|amber|emerald|purple|sky)-[0-9]" src` → hanya sisa yang disengaja (didokumentasikan)
- [ ] `npm run test`, `npm run lint`, `npm run build` PASS
- [ ] Cek visual dev server (mode offline/Supabase baru) 375/768/1440 × terang/gelap; pre-delivery checklist `pro-rules.md`
- [ ] Update `README.md` + `PROGRESS.md` (bagian KPI Promax); commit

### Task 14: Backend & deploy (butuh user)

- [ ] User membuat Supabase project baru → kirim URL & anon key; `.env.local` dibuat
- [ ] Jalankan migrasi 0001–0017 (SQL Editor atau Supabase MCP), deploy Edge Function `delete-auth-user`
- [ ] User menjalankan `! npx vercel@latest deploy --prod --yes` dari folder KPI Promax (project baru `kpi-promax`), set env `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` di Vercel
- [ ] Supabase Site URL → domain Vercel baru; buat Admin pertama

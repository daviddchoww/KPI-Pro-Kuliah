# KPI PRO (Performax) — Spesifikasi Pembuatan Ulang Aplikasi

> **Untuk:** Claude Code
> **Peran Anda:** Full-stack engineer yang membangun aplikasi ini dari nol.
> **Bahasa UI aplikasi:** Bahasa Indonesia. **Bahasa kode & komentar:** Inggris.
> **Dokumen ini adalah sumber kebenaran (source of truth).** Jika ada hal yang tidak tertulis di sini, lihat bagian [17. Keputusan & Ambiguitas](#17-keputusan--ambiguitas) sebelum menebak.

---

## 0. CARA MENGERJAKAN (BACA DULU)

1. **Jangan langsung menulis kode.** Baca seluruh dokumen, lalu buat rencana implementasi bertahap dan tunjukkan ke saya untuk disetujui (lihat [Fase Pengerjaan](#16-fase-pengerjaan)).
2. Kerjakan **fase per fase**. Setelah tiap fase selesai: jalankan `npm run build` + `npm run lint`, pastikan hijau, lalu commit dengan pesan konvensional (`feat:`, `fix:`, `chore:`) dan lapor ke saya sebelum lanjut.
3. **Jangan** menambah dependensi di luar daftar di [bagian 2](#2-tech-stack-wajib) tanpa bertanya.
4. **Jangan** membuat halaman/fitur yang tidak diminta di dokumen ini.
5. Semua angka, nama, dan tanggal contoh di dokumen ini adalah **seed data yang harus benar-benar dibuat**, bukan sekadar ilustrasi.
6. Jika menemukan kontradiksi dalam dokumen ini, hentikan pekerjaan dan tanyakan — jangan diam-diam memilih salah satu.

---

## 1. RINGKASAN PRODUK

KPI Pro (nama internal: **Performax**) adalah aplikasi web berbasis dashboard yang menggabungkan dua domain:

1. **Manajemen project** — beserta tahapan (fase), budget & pengeluaran, tim, dan metrik kualitas.
2. **Penilaian performa karyawan** — hardskill & softskill dinilai oleh manager, dengan sistem ranking dan kriteria yang dapat dikonfigurasi.

**Tujuan:** memberi gambaran menyeluruh performa project dan karyawan dalam satu tempat, memudahkan manager menilai secara objektif, dan menampilkan peringkat performer.

**Konvensi produk**

| Aspek | Nilai |
|---|---|
| Bahasa antarmuka | Indonesia |
| Mata uang | Rupiah, format `Rp 150.000.000` (pemisah ribuan titik, tanpa desimal) |
| Skema skor | 0–100 (integer) |
| Format tanggal tampilan | `DD/MM/YYYY` |
| Format tanggal penyimpanan | `YYYY-MM-DD` (ISO date string) |

---

## 2. TECH STACK (WAJIB)

- **Build tool:** Vite
- **Framework:** React 18 + TypeScript (strict mode aktif)
- **Styling:** Tailwind CSS
- **Komponen UI:** shadcn/ui (install per-komponen sesuai kebutuhan, jangan install semuanya)
- **Ikon:** lucide-react
- **Charting:** Recharts (bar chart distribusi status; radial/gauge untuk rata-rata skor)
- **Routing:** React Router v6
- **State/Data:** Zustand + persist middleware ke `localStorage`
- **Form:** react-hook-form + zod untuk validasi
- **Tanggal:** date-fns (locale `id`)
- **Testing:** Vitest + React Testing Library (khusus untuk logika skor, agregasi, dan format — bukan snapshot UI)

**Aturan arsitektur data:** semua akses data melewati lapisan repository (`src/data/repositories/*`). Komponen **tidak boleh** menyentuh `localStorage` atau store secara langsung untuk operasi CRUD — selalu lewat repository. Tujuannya agar backend asli (Supabase/PostgreSQL) bisa dipasang nanti tanpa menyentuh komponen.

---

## 3. STRUKTUR FOLDER

```
src/
  main.tsx
  App.tsx                    # Router + AppLayout
  components/
    layout/
      AppLayout.tsx
      Sidebar.tsx
      PageHeader.tsx         # judul + subjudul + slot aksi kanan
    ui/                      # shadcn/ui generated
    common/
      StatCard.tsx
      DataCard.tsx           # kartu putih + judul + slot aksi
      ProgressBar.tsx
      StatusBadge.tsx        # badge status project
      RoleBadge.tsx          # employee | manager
      RatingBadge.tsx        # Top Performer | Average | Need Improvement
      Avatar.tsx             # inisial + warna deterministik
      GaugeChart.tsx
      ScoreSlider.tsx        # slider 0-100 + input angka tersinkron
      EmptyState.tsx
      SearchInput.tsx
      ConfirmDialog.tsx
  features/
    dashboard/
    projects/
    employees/
    kpi/
    ranking/
    criteria/
  data/
    types.ts                 # semua tipe entitas
    seed.ts                  # seed data awal
    store.ts                 # Zustand store + persist
    repositories/
      employees.ts
      projects.ts
      phases.ts
      expenses.ts
      contributions.ts
      criteria.ts
      assessments.ts
      auditLog.ts
  lib/
    format.ts                # formatRupiah, formatDate, formatPercent
    scoring.ts               # hitung total score, rating, agregasi
    audit.ts                 # helper pencatatan audit
    cn.ts
  constants/
    statuses.ts
    categories.ts
```

---

## 4. MODEL DATA

Tulis persis seperti ini di `src/data/types.ts`. Semua `id` adalah string UUID.

```ts
export type Role = 'employee' | 'manager';

export type ProjectStatus =
  | 'Planning' | 'Ongoing' | 'Review'
  | 'Revision' | 'Completed' | 'Delayed';

export type PhaseStatus = 'Not Started' | 'In Progress' | 'Done';

export type CriteriaType = 'hardskill' | 'softskill';

export type Rating = 'Top Performer' | 'Average' | 'Need Improvement';

export type ExpenseCategory =
  | 'SDM' | 'Infrastruktur' | 'Lisensi'
  | 'Marketing' | 'Operasional' | 'Lainnya';

export interface Employee {
  id: string;
  nama: string;
  email: string;
  posisi: string;          // jabatan, mis. "Frontend Developer"
  departemen: string;      // mis. "Engineering"
  role: Role;
  tanggalBergabung: string;  // YYYY-MM-DD
}

export interface Project {
  id: string;
  nama: string;
  deskripsi: string;
  status: ProjectStatus;
  managerId: string | null;      // -> Employee.id (role manager)
  tanggalMulai: string | null;
  tanggalSelesai: string | null;
  deadline: string | null;
  budget: number;                // Rupiah
  budgetTerpakai: number;        // Rupiah, diturunkan dari total Expense
  qualityScore: number;          // 0-100
  teamPerformance: number;       // 0-100
  issueHandling: number;         // 0-100
  completionRate: number;        // 0-100 (persen)
  memberIds: string[];           // -> Employee.id[]
  createdAt: string;             // ISO datetime
}

export interface ProjectPhase {
  id: string;
  projectId: string;
  nama: string;                  // mis. "Front End", "A", "B"
  bobot: number;                 // persen, default 25
  picId: string | null;          // -> Employee.id
  deadline: string | null;
  status: PhaseStatus;           // default 'Not Started'
  progress: number;              // 0-100, default 0
}

export interface Expense {
  id: string;
  projectId: string;
  tanggal: string;               // YYYY-MM-DD
  nominal: number;               // Rupiah, positif; ditampilkan negatif merah
  kategori: ExpenseCategory;     // default 'Lainnya'
  dilaporkanOleh: string;        // nama atau email bebas
  keterangan: string;            // "Digunakan untuk apa?"
}

export interface Contribution {
  id: string;
  projectId: string;
  employeeId: string;
  persentase: number;            // 0-100
}

export interface KpiCriteria {
  id: string;
  nama: string;
  deskripsi: string;             // pertanyaan panduan
  tipe: CriteriaType;
  skorMaks: 100;
  aktif: boolean;
  urutan: number;
}

export interface CriteriaScore {
  criteriaId: string;
  nilai: number;                 // 0-100
  catatan: string;
}

export interface KpiAssessment {
  id: string;
  employeeId: string;
  penilaiId: string;             // -> Employee.id (manager)
  periode: string;               // teks bebas, mis. "Q1 2025"
  projectId: string | null;      // opsional
  scores: CriteriaScore[];
  totalScore: number;            // dihitung, dibulatkan 1 desimal
  rating: Rating;                // diturunkan dari totalScore
  strength: string;
  weakness: string;
  recommendation: string;
  createdAt: string;             // ISO datetime
}

export interface AuditLog {
  id: string;
  entitas: 'Project' | 'Employee' | 'KpiAssessment' | 'ProjectPhase' | 'KpiCriteria' | 'Expense';
  entitasId: string;
  userEmail: string;
  waktu: string;                 // ISO datetime
  fieldDiubah: string;           // mis. "member_ids", "manager_id", atau "Penilaian dibuat"
  nilaiLama: string | null;
  nilaiBaru: string | null;
}
```

**Catatan relasi & turunan**

- `Project.budgetTerpakai` **selalu dihitung ulang** dari `SUM(Expense.nominal)` untuk project tersebut. Field ini boleh diisi manual saat pembuatan project (nilai awal), tapi setelah ada expense, nilai turunan yang menang. Simpan nilai awal sebagai baseline `budgetTerpakaiAwal` bila perlu — putuskan dan catat di kode.
- Menghapus Employee: tolak jika ia masih `managerId` sebuah project atau punya penilaian. Tampilkan pesan jelas.
- Menghapus Project: hapus juga phases, expenses, contributions miliknya (cascade), dan set `projectId = null` pada assessment terkait.

---

## 5. LOGIKA SKOR & RATING (KONFIRMASI, BUKAN PERKIRAAN)

Implementasikan di `src/lib/scoring.ts` dan **tulis unit test-nya**.

```
totalScore = rata-rata nilai dari SELURUH kriteria AKTIF (hardskill + softskill)
           = sum(nilai kriteria aktif) / jumlah(kriteria aktif)
```

- Kriteria yang **nonaktif** tidak muncul di form dan tidak ikut dihitung.
- Jika tidak ada kriteria aktif, `totalScore = 0`.
- Bulatkan ke 1 desimal untuk tampilan (`96.0`), simpan nilai penuh.

**Ambang rating (legenda resmi, tampilkan di halaman detail penilaian):**

| Rentang | Rating | Warna |
|---|---|---|
| 90–100 | Top Performer | kuning/amber + ikon trofi |
| 70–89 | Average | biru + ikon panah naik |
| < 70 | Need Improvement | merah + ikon peringatan |

Badge rating pada form Buat Penilaian **berubah real-time** saat slider digeser.

**Agregasi lain**

- `Rata-rata Skor KPI` (dashboard) = rata-rata `totalScore` dari seluruh penilaian yang ada.
- `Skor KPI karyawan` = rata-rata `totalScore` seluruh penilaian karyawan tersebut; tampilkan `-` jika belum pernah dinilai.
- `KPI Dinilai Bulan Ini` = jumlah penilaian dengan `createdAt` di bulan berjalan.
- `Belum dinilai` = jumlah karyawan tanpa penilaian di bulan berjalan.
- `Top Performer` (kartu dashboard) = jumlah karyawan dengan rata-rata skor ≥ 90.
- `Progress Tahapan` sebuah project = `sum(bobot × progress) / sum(bobot)`. Ini **berbeda** dari `completionRate` (lihat [17](#17-keputusan--ambiguitas)).

---

## 6. LAYOUT GLOBAL

**Struktur:** sidebar kiri fixed (gelap) + area konten kanan (latar terang `#F8FAFC`).

**Sidebar (atas → bawah)**

1. Branding "KPI Pro" dengan ikon `BarChart3` biru di kiri atas.
2. Menu navigasi (ikon + label):
   | # | Label | Ikon (lucide) | Rute |
   |---|---|---|---|
   | 1 | Dashboard | `LayoutGrid` | `/dashboard` |
   | 2 | Projects | `FolderKanban` | `/projects` |
   | 3 | Karyawan | `Users` | `/karyawan` |
   | 4 | KPI Karyawan | `BarChart3` | `/kpi` |
   | 5 | Ranking | `Trophy` | `/ranking` |
   | 6 | Kriteria KPI | `Star` | `/kriteria` |
3. Item aktif: background biru penuh, teks putih, sudut membulat.
4. Tombol collapse sidebar (ikon panah) di bagian bawah. Saat collapsed: hanya ikon, lebar ~64px, label muncul sebagai tooltip. Simpan preferensi collapse di localStorage.

**PageHeader** (dipakai semua halaman): judul besar bold + subjudul abu-abu di bawahnya, dengan slot tombol aksi utama di kanan atas.

**Rute lengkap**

```
/                  -> redirect ke /dashboard
/dashboard
/projects
/projects/:id
/karyawan
/karyawan/:id
/kpi
/kpi/new
/kpi/:id
/ranking
/kriteria
*                  -> halaman 404 sederhana
```

---

## 7. TEMA & WARNA

| Token | Nilai | Penggunaan |
|---|---|---|
| Sidebar | navy gelap `#0F172A` | background sidebar |
| Primer | biru `#2563EB` | tombol utama, item aktif, aksen |
| Surface | putih `#FFFFFF` | kartu |
| Background | `#F8FAFC` | area konten |
| Border | `#E2E8F0` | garis kartu |
| Teks utama | `#0F172A` | judul |
| Teks sekunder | `#64748B` | subjudul, label |

**Badge semantik**

| Konteks | Warna |
|---|---|
| Ongoing | hijau |
| Planning | biru |
| Review | ungu |
| Revision | oranye |
| Completed | abu-abu gelap / teal |
| Delayed | merah |
| Role employee | biru |
| Role manager | ungu |
| Top Performer | kuning/amber |
| Average | biru |
| Need Improvement | merah |
| Deadline | teks merah |

Definisikan seluruh warna sebagai CSS variable + extend `tailwind.config`. Jangan hardcode hex di komponen.

---

## 8. HALAMAN DASHBOARD (`/dashboard`)

**Header:** "Dashboard" — "Overview performa project & karyawan".

**Baris 4 kartu statistik** (ikon berwarna di kanan atas tiap kartu):

| Kartu | Angka | Keterangan | Ikon |
|---|---|---|---|
| TOTAL PROJECT | jumlah project (seed: 3) | "N Ongoing" (seed: 2 Ongoing) | folder, biru |
| TOTAL KARYAWAN | jumlah karyawan (seed: 5) | "Aktif" | orang, ungu |
| KPI DINILAI BULAN INI | seed: 0 | "N belum dinilai" (seed: 5) | chart, hijau |
| TOP PERFORMER | seed: 1 | "Skor >= 90" | trofi, kuning |

**Kartu RATA-RATA SKOR KPI:** gauge/radial progress besar menampilkan angka (seed: `96.0 /100`), dengan label rating di bawahnya (seed: "Top Performer").

**Kartu DISTRIBUSI STATUS PROJECT:** bar chart vertikal (Recharts). Sumbu-Y jumlah project (mulai 0, tick integer). Sumbu-X kategori status yang **memiliki data** (seed: Planning, Ongoing). Warna batang mengikuti warna semantik status.

**Bagian PROJECT TERBARU:** daftar project terbaru (urut `createdAt` desc, maks 5) + link "Lihat Semua →" ke `/projects`. Tiap baris: nama project, deadline, progress bar + persentase, badge status berwarna. Baris dapat diklik → detail project.

---

## 9. HALAMAN PROJECTS (`/projects`)

**Header:** "Projects" — "Kelola semua project dan tahapannya". Tombol "+ Tambah Project" kanan atas.

**Toolbar:** search bar `Cari project…` (filter pada nama + deskripsi, case-insensitive) + dropdown filter status (default `All`; opsi: All, Planning, Ongoing, Review, Revision, Completed, Delayed).

**Grid kartu project (2 kolom, responsive → 1 kolom di mobile).** Tiap kartu:

- Nama project (bold) + badge status berwarna
- Deskripsi singkat (truncate 2 baris)
- Label "Completion Rate" + persentase di kanan
- Progress bar
- Baris bawah: `Deadline: <tanggal>` dan `Budget: Rp <nominal>`
- Seluruh kartu clickable → `/projects/:id`

**Empty state** bila hasil filter kosong: "Tidak ada project yang cocok."

---

## 10. HALAMAN DETAIL PROJECT (`/projects/:id`)

**Header:** tombol kembali (panah), nama project + badge status, deskripsi, tombol "Edit" di kanan.

**Baris 4 kartu KPI Metrics** (masing-masing dengan ikon + progress bar):

| Metrik | Ikon | Contoh |
|---|---|---|
| Quality Score | bintang | 95 |
| Team Performance | orang | 80 |
| Issue Handling | petir | 100 |
| Completion Rate | centang | 37% |

**Kartu BUDGET**
- Judul "Budget" dengan ikon `$`. Tombol "+ Tambah Laporan" di kanan.
- Menampilkan `Terpakai: Rp X` (kiri) dan `Total: Rp Y` (kanan), progress bar + `N% terpakai`.
- Jika terpakai > total: progress bar merah dan tampilkan peringatan "Melebihi budget".
- Sub-bagian **RIWAYAT PENGELUARAN**: daftar pengeluaran — judul/keterangan, tanggal, kategori (badge), dilaporkan oleh, nominal ditampilkan **merah dengan tanda minus** (`- Rp 5.000.000`). Urut tanggal desc.

**Form Tambah Laporan** — muncul **inline di dalam kartu Budget** (bukan modal):
| Field | Tipe | Wajib | Default |
|---|---|---|---|
| Tanggal | date | ya | hari ini |
| Jumlah (Rp) | number | ya | — |
| Kategori | dropdown: SDM, Infrastruktur, Lisensi, Marketing, Operasional, Lainnya | tidak | Lainnya |
| Dilaporkan oleh | text (nama/email) | tidak | — |
| Keterangan | text — placeholder "Digunakan untuk apa?" | tidak | — |

Tombol: **Batal**, **Simpan**. Setelah simpan: `budgetTerpakai` bertambah, entri baru muncul di riwayat, form tertutup dan ter-reset.

**Kartu TAHAPAN PROJECT**
- Tombol "+ Tambah Tahapan" di kanan.
- Daftar tahapan. Tiap tahapan menampilkan: nama tahapan, `Bobot: X%`, PIC (nama karyawan), tanggal target/deadline, badge status (Not Started / In Progress / Done), ikon edit & hapus, progress bar + persentase, dan skor per metrik (Quality / Team / Issue).
- **Penting:** skor Quality/Team/Issue pada kartu tahapan **berasal dari metrik project**, bukan diinput pada form tahapan.

**Form Tambah/Edit Tahapan** — inline di dalam kartu Tahapan:
| Field | Tipe | Wajib | Default |
|---|---|---|---|
| Nama | text (mis. "Front End") | ya | — |
| Status | dropdown: Not Started / In Progress / Done | tidak | Not Started |
| Bobot (%) | number 0–100 | tidak | 25 |
| Progress (%) | number 0–100 | tidak | 0 |
| Deadline | date | tidak | — |
| PIC | dropdown karyawan, placeholder "Pilih PIC" | tidak | — |

Tombol: **Batal**, **Simpan**. Hapus tahapan wajib lewat `ConfirmDialog`.

**Kartu TIMELINE:** Mulai, Selesai, Deadline — nilai **Deadline ditandai merah**.

**Kartu TIM & KONTRIBUSI** (judul menyertakan jumlah anggota, mis. "Tim & Kontribusi (4)"):
Daftar anggota diurutkan berdasarkan kontribusi desc dan diberi peringkat `#1, #2, …`. Tiap baris: avatar inisial, nama, posisi, ikon edit (mengubah persentase kontribusi), progress bar kontribusi + persentase.

**Kartu RIWAYAT PERUBAHAN:** audit log — email user, tanggal & jam, dan field yang diubah (mis. `member_ids`, `manager_id`). Panel memiliki tinggi tetap dan dapat di-scroll. Urut waktu desc.

---

## 11. HALAMAN KARYAWAN (`/karyawan`)

**Header:** "Karyawan" — "Kelola data karyawan perusahaan". Tombol "+ Tambah Karyawan".

**Toolbar:** search bar `Cari nama, posisi, departemen…` (filter ketiga field tersebut).

**Grid kartu karyawan (2 kolom).** Tiap kartu: avatar inisial berwarna, nama (bold), posisi, departemen, email, badge role (employee = biru, manager = ungu), dan **lingkaran skor KPI di kanan** — menampilkan rata-rata skor 0–100 (mis. `96`) atau `-` bila belum dinilai. Kartu clickable → `/karyawan/:id`.

**Form Tambah/Edit Karyawan** (modal/dialog):
| Field | Tipe | Wajib |
|---|---|---|
| Nama Lengkap | text | ya |
| Email | email (validasi format + unik) | ya |
| Jabatan/Posisi | text | tidak |
| Departemen | text | tidak |
| Role | dropdown: employee / manager | tidak (default employee) |
| Tanggal Bergabung | date | tidak |

Tombol: **Batal**, **Simpan Karyawan**.

---

## 12. HALAMAN DETAIL KARYAWAN (`/karyawan/:id`)

**Header:** tombol kembali, nama karyawan + `posisi · departemen`, tombol "Edit".

**Baris atas 3 area:**
- **Kartu profil (kiri):** avatar inisial besar, nama, email, badge role, lalu detail: Bergabung (tanggal), Posisi, Departemen.
- **Kartu tengah:** "Rata-rata Skor KPI" sebagai angka besar (`0` bila belum ada penilaian).
- **Kartu kanan (2 kotak kecil):** "Total Penilaian" (jumlah penilaian KPI) dan "Project Diikuti" (jumlah project yang memuat karyawan ini di `memberIds`).

**Bagian bawah, 2 kolom:**
- **RIWAYAT KPI:** daftar penilaian karyawan (periode, total skor, badge rating, tanggal) + link "+ Buat Penilaian" (prefill karyawan ini). Empty state: "Belum ada penilaian KPI".
- **PROJECT YANG DIIKUTI:** daftar project + progress bar + persentase. Empty state: "Belum mengikuti project".

---

## 13. HALAMAN KPI KARYAWAN (`/kpi`) & FORM PENILAIAN

### 13.1 Daftar (`/kpi`)

**Header:** "KPI Karyawan" — "Penilaian performa karyawan oleh manager". Tombol "+ Buat Penilaian".

**Toolbar:** search bar `Cari nama karyawan atau periode…`.

**Daftar penilaian.** Tiap baris: avatar inisial, nama karyawan, `posisi · Periode: Q1`, "Total Score" (angka besar, mis. `96`), dan badge "Top Performer" (kuning + trofi) bila skor ≥ 90. Baris clickable → `/kpi/:id`.

### 13.2 Form Buat Penilaian (`/kpi/new`)

**Header:** "Buat Penilaian KPI" — "Penilaian performa karyawan".

**Section IDENTITAS PENILAIAN**
| Field | Tipe | Wajib |
|---|---|---|
| Karyawan yang Dinilai | dropdown, placeholder "Pilih Karyawan" | ya |
| Penilai (Manager) | dropdown (hanya role `manager`), placeholder "Pilih Penilai" | ya |
| Periode Penilaian | text, placeholder "Q1 2025, Mei 2025" | ya |
| Project Terkait (Opsional) | dropdown, placeholder "Pilih Project" | tidak |

**Kartu TOTAL SKOR:** angka besar hasil auto-hitung dari seluruh kriteria + **badge rating dinamis** di kanan yang berubah real-time (saat semua nilai 0 → "Need Improvement").

**Section PENILAIAN HARDSKILL** — dirender **dinamis dari kriteria aktif bertipe `hardskill`**. Tiap kriteria = nama + deskripsi + slider 0–100 + input angka tersinkron + textarea "Catatan…".

Kriteria seed:
1. **Kecepatan Kerja** — "Apakah karyawan menyelesaikan tugas tepat waktu atau sering terlambat?"
2. **Kualitas Hasil Kerja** — "Apakah output pekerjaan memenuhi standar kualitas yang ditetapkan?"
3. **Tingkat Error/Bug** — "Seberapa banyak error atau bug yang dihasilkan dalam pekerjaan?"
4. **Penguasaan Teknologi** — "Seberapa baik karyawan menguasai tools dan teknologi yang digunakan?"

**Section PENILAIAN SOFTSKILL** — dirender dinamis dari kriteria aktif bertipe `softskill`, format identik.

Kriteria seed:
1. **Komunikasi** — "Kemampuan berkomunikasi dengan tim dan stakeholder"
2. **Kerja Tim** — "Kemampuan bekerja sama dan berkolaborasi dalam tim"
3. **Inisiatif & Kreativitas** — "Apakah karyawan aktif memberikan ide dan solusi?"
4. **Adaptabilitas** — "Kemampuan beradaptasi dengan perubahan dan situasi baru"

**Section KOMENTAR EVALUASI** (3 textarea):
- Strength (Kelebihan) — "Apa kelebihan karyawan ini?"
- Weakness (Kelemahan) — "Apa kelemahan yang perlu diperbaiki?"
- Recommendation (Rekomendasi) — "Rekomendasi untuk pengembangan karyawan"

**Tombol bawah:** **Batal** (kembali ke `/kpi`), **Simpan Penilaian**.

Saat simpan: buat `KpiAssessment` + catat audit log dengan `fieldDiubah: "Penilaian dibuat"`, lalu redirect ke `/kpi/:id`.

### 13.3 Detail Penilaian (`/kpi/:id`)

**Header:** "Detail Penilaian KPI" + `Periode: <Qx>`, tombol "Edit".

- **Kartu kiri:** avatar, nama, posisi, departemen, `Dinilai oleh: <manager>`.
- **Kartu kanan:** "Total Skor Akhir" (angka besar `/ 100`) + badge rating + **legenda ambang** (90–100 Top Performer, 70–89 Average, <70 Need Improvement).
- **Dua kolom Hardskill & Softskill:** tiap kriteria = nama + progress bar + skor (+ catatan bila diisi).
- **Kartu "Riwayat Perubahan":** log perubahan (mis. "Perubahan: Penilaian dibuat", email user, tanggal/jam).
- **Section Strength / Weakness / Recommendation:** hanya dirender bila diisi (tidak menampilkan kartu kosong).

---

## 14. HALAMAN RANKING (`/ranking`)

**Header:** "Ranking Karyawan" — "Peringkat performa karyawan berdasarkan KPI".

**Dropdown kanan atas = filter PERIODE** (bukan status). Opsi: `All` + seluruh nilai `periode` unik dari data penilaian (mis. `Q1 2025`).

**Baris 3 kartu ringkasan berwarna:**
| Kartu | Warna | Ikon | Isi |
|---|---|---|---|
| Top Performer | kuning | trofi | jumlah karyawan skor 90–100 |
| Average | biru | panah naik | jumlah karyawan skor 70–89 |
| Need Improvement | merah | peringatan | jumlah karyawan skor <70 |

**Daftar dikelompokkan per kategori**, dengan heading seperti "Top Performer (skor 90-100)". Tiap baris: medali peringkat (#1 emas, #2 perak, #3 perunggu, selanjutnya angka), avatar inisial, nama, `posisi · periode`, skor besar di kanan, dan badge rating.

Karyawan tanpa penilaian **tidak muncul** di ranking.

---

## 15. HALAMAN KRITERIA KPI (`/kriteria`)

**Header:** "Kriteria KPI" — "Kelola kriteria penilaian hardskill & softskill". Tombol "+ Tambah Kriteria".

**Dua kolom kartu:** "Hardskill (4)" dan "Softskill (4)" — angka dalam kurung adalah jumlah kriteria pada tipe tersebut.

Tiap kartu kriteria berisi: nama kriteria (bold), deskripsi/pertanyaan panduan, `Skor maks: 100`, **toggle switch aktif/nonaktif (biru)**, ikon edit (pensil), ikon hapus (tempat sampah merah).

**Form Tambah/Edit Kriteria:** Nama*, Deskripsi, Tipe (hardskill/softskill), Aktif (toggle). Skor maks terkunci di 100.

**Perilaku penting:** kriteria bersifat dinamis dan **menjadi sumber field pada form Buat Penilaian**. Menonaktifkan kriteria → hilang dari form baru dan tidak ikut perhitungan penilaian baru. Penilaian **lama tetap menyimpan** skor kriteria tersebut dan tetap ditampilkan apa adanya di halaman detail (dengan penanda "nonaktif"). Hapus kriteria wajib lewat `ConfirmDialog` dengan peringatan bahwa penilaian lama tetap menyimpan datanya.

---

## 16. AUDIT LOG

Setiap perubahan pada Project, Employee, KpiAssessment, ProjectPhase, KpiCriteria, dan Expense **wajib** menghasilkan entri `AuditLog`: siapa (email), kapan, field apa, nilai lama → nilai baru.

Karena belum ada autentikasi, gunakan **user aktif tiruan** yang dapat dikonfigurasi di satu tempat (`src/constants/currentUser.ts`), misalnya `dewi@company.com`. Jangan sebar konstanta ini ke banyak file.

Implementasikan helper `logChange(entitas, entitasId, before, after)` di `src/lib/audit.ts` yang melakukan diff otomatis per-field, sehingga repository cukup memanggil satu fungsi.

---

## 17. SEED DATA

Buat di `src/data/seed.ts`. Data harus konsisten sehingga angka dashboard di [bagian 8](#8-halaman-dashboard-dashboard) muncul persis seperti tertulis.

**Karyawan (5)**

| Nama | Posisi | Departemen | Email | Role |
|---|---|---|---|---|
| Budi Santoso | Frontend Developer | Engineering | budi@company.com | employee |
| Siti Rahayu | Backend Developer | Engineering | siti@company.com | employee |
| Andi Wijaya | QA Engineer | Quality | andi@company.com | employee |
| Dewi Kusuma | Project Manager | Management | dewi@company.com | manager |
| Rizky Pratama | UI/UX Designer | Design | rizky@company.com | employee |

Tanggal bergabung: isi nilai wajar sepanjang 2023–2024.

**Project (3)**

| Nama | Status | Completion | Deadline | Budget |
|---|---|---|---|---|
| Sistem E-Commerce Toko Online | Ongoing | 55% | 2025-06-30 | Rp 150.000.000 |
| Aplikasi Mobile HR Internal | Ongoing | 90% | 2025-03-31 | Rp 80.000.000 |
| Dashboard Analytics Data | Planning | 5% | 2025-09-30 | Rp 120.000.000 |

Manager ketiganya: Dewi Kusuma. Isi `memberIds` bervariasi, dan metrik contoh untuk project pertama: Quality 95, Team 80, Issue 100.

**Tahapan:** minimal 3 tahapan pada project pertama (mis. "Front End", "Back End", "QA") dengan bobot, PIC, status, dan progress bervariasi.

**Pengeluaran:** minimal 3 entri pada project pertama, kategori berbeda (mis. Lisensi, Infrastruktur, SDM), sehingga `budgetTerpakai` terisi wajar.

**Kontribusi:** untuk anggota project pertama, persentase bervariasi dan berjumlah 100.

**Kriteria KPI:** 8 kriteria persis seperti daftar di [13.2](#132-form-buat-penilaian-kpinew), semuanya `aktif: true`.

**Penilaian KPI (1 entri):** Siti Rahayu, dinilai oleh Dewi Kusuma, periode `Q1 2025`, total score `96`, rating `Top Performer`, `createdAt` **di bulan lampau** (mis. `2025-01-15`) agar kartu "KPI Dinilai Bulan Ini" bernilai 0 sementara rata-rata skor tetap 96.0.

**Audit log:** beberapa entri contoh pada project pertama dengan field `member_ids` dan `manager_id`.

---

## 18. KEPUTUSAN & AMBIGUITAS

Dokumen sumber punya beberapa inkonsistensi. Berikut keputusannya — **ikuti ini, jangan tafsirkan ulang**:

1. **Skala skor karyawan.** Sumber menampilkan `9.6` pada kartu karyawan tapi `96` pada halaman KPI. **Keputusan:** seluruh aplikasi memakai skala **0–100**. Kartu karyawan menampilkan `96`, bukan `9.6`.
2. **Completion Rate vs progress tahapan.** Kartu project menampilkan 55% sementara detail menampilkan 37%. **Keputusan:** `completionRate` adalah field tersimpan dan dapat diedit — itulah yang tampil di kartu project dan di kartu metrik. Progress berbasis bobot tahapan ditampilkan **terpisah** di kartu Tahapan sebagai "Progress Tahapan: N%". Keduanya tidak saling menimpa.
3. **Budget Terpakai.** Dapat diisi manual saat pembuatan project, namun setelah ada `Expense`, nilai yang ditampilkan adalah hasil penjumlahan expense. Dokumentasikan perilaku ini di komentar kode.
4. **Bobot tahapan tidak wajib berjumlah 100.** Tampilkan peringatan lembut bila total ≠ 100, tapi jangan blokir penyimpanan.
5. **Autentikasi tidak dibuat.** Tidak ada halaman login. Gunakan user tiruan untuk audit log.
6. **Top bar Base44** (Preview, Dashboard, ikon device, "DC +", "...", Upgrade, ikon roket) adalah UI editor Base44 — **BUKAN bagian aplikasi** dan tidak boleh direplikasi.

---

## 19. FASE PENGERJAAN

Kerjakan berurutan. Berhenti dan lapor di akhir tiap fase.

| Fase | Isi | Selesai bila |
|---|---|---|
| **0** | Scaffold Vite + React + TS + Tailwind + shadcn/ui + router. Konfigurasi tema & warna. Sidebar + AppLayout + PageHeader + rute kosong. | Navigasi antar 6 halaman berjalan, sidebar collapse berfungsi |
| **1** | `types.ts`, `seed.ts`, Zustand store + persist, seluruh repository, `lib/format.ts`, `lib/scoring.ts`, `lib/audit.ts` + unit test scoring & format | `npm test` hijau, data ter-seed di localStorage |
| **2** | Komponen `common/*`: StatCard, DataCard, ProgressBar, semua Badge, Avatar, GaugeChart, ScoreSlider, EmptyState, SearchInput, ConfirmDialog | Semua komponen dipakai minimal sekali dan konsisten |
| **3** | Halaman Kriteria KPI (CRUD penuh + toggle aktif) | Kriteria bisa ditambah/edit/toggle/hapus dan tersimpan |
| **4** | Halaman Karyawan: daftar, search, form tambah/edit, detail karyawan | CRUD karyawan berjalan penuh |
| **5** | Halaman KPI: daftar, form Buat Penilaian (dinamis dari kriteria), detail penilaian | Total skor & badge rating real-time sesuai ambang |
| **6** | Halaman Projects: daftar, filter, form tambah/edit, detail project (metrik, budget + expense inline, tahapan inline, timeline, tim & kontribusi) | Seluruh interaksi di detail project berfungsi |
| **7** | Dashboard (4 stat card, gauge, bar chart, project terbaru) + halaman Ranking (filter periode, 3 kartu, pengelompokan + medali) | Angka dashboard cocok dengan seed data |
| **8** | Audit log tampil di detail project & detail penilaian. Polish: responsive, empty state, loading, 404, aksesibilitas dasar | Build & lint bersih, semua kriteria [20](#20-definition-of-done) terpenuhi |

---

## 20. DEFINITION OF DONE

- [ ] `npm run build` dan `npm run lint` bersih, tanpa error TypeScript (`strict: true`).
- [ ] Semua 10 rute dapat diakses dan tidak ada dead link.
- [ ] Seluruh teks UI berbahasa Indonesia; tidak ada teks placeholder bahasa Inggris yang bocor.
- [ ] Rupiah selalu diformat `Rp 150.000.000`; tanggal tampilan `DD/MM/YYYY`.
- [ ] Total skor & rating mengikuti ambang 90/70 secara konsisten di form, detail, kartu, dan ranking.
- [ ] Menonaktifkan sebuah kriteria menghilangkannya dari form penilaian baru dan mengubah perhitungan total.
- [ ] Menambah laporan pengeluaran menaikkan "Terpakai" dan muncul merah di riwayat.
- [ ] Setiap create/update/delete menghasilkan entri audit log yang terlihat di UI.
- [ ] Data bertahan setelah refresh browser (localStorage).
- [ ] Tersedia tombol/menu "Reset ke data awal" untuk memuat ulang seed.
- [ ] Layout responsive: grid 2 kolom menjadi 1 kolom di bawah 768px; sidebar menjadi drawer di mobile.
- [ ] Tidak ada warna hardcode di komponen — semua lewat token tema.
- [ ] Unit test untuk `scoring.ts` dan `format.ts` lulus.

---

## 21. YANG TIDAK PERLU DIBUAT

- Autentikasi / login / manajemen akun
- Backend server, API, atau database sungguhan (siapkan repository layer saja)
- Notifikasi, email, export PDF/Excel
- Multi-bahasa / dark mode
- Top bar Base44

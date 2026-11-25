export type Role = 'employee' | 'supervisor' | 'manager' | 'admin';

/**
 * Akun hasil Sign Up yang menunggu keputusan Admin (tabel signup_requests,
 * migrations/0010). `matchedEmployeeId` = karyawan yang emailnya sama dan
 * belum punya akun — hanya klaim, belum ditautkan.
 */
export interface SignupRequest {
  id: string;
  authUserId: string;
  email: string;
  nama: string;
  matchedEmployeeId: string | null;
  createdAt: string;
}

export type ProjectStatus =
  | 'Planning' | 'Ongoing' | 'Review'
  | 'Revision' | 'Completed' | 'Delayed';

export type PhaseStatus = 'Not Started' | 'In Progress' | 'Done';

export type CriteriaType = 'hardskill' | 'softskill';

export type Rating = 'Top Performer' | 'Average' | 'Need Improvement';

export interface Employee {
  id: string;
  nama: string;
  email: string;
  posisi: string;          // jabatan, mis. "Frontend Developer"
  departemen: string;      // mis. "Engineering"
  role: Role;
  tanggalBergabung: string;  // YYYY-MM-DD
  authUserId: string | null; // -> auth.users.id, null bila belum ada akun login
  // Diisi sendiri oleh pemilik akun lewat halaman Profil (migrations/0016).
  telepon?: string;
  fotoPath?: string | null;  // path di bucket privat "avatars": <employee_id>/<file>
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
  /** Rata-rata nilai laporan harian terkonfirmasi (dihitung database, 0019); null = belum dinilai. */
  nilai: number | null;
  /** Jumlah laporan terkonfirmasi yang membentuk `nilai`. */
  jumlahLaporanDinilai: number;
}

export interface ManHourEntry {
  id: string;
  projectId: string;
  employeeId: string;
  tanggal: string;                // YYYY-MM-DD
  jam: number;                    // jumlah jam kerja
  keterangan: string;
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
  entitas: 'Project' | 'Employee' | 'KpiAssessment' | 'ProjectPhase' | 'KpiCriteria' | 'ManHour';
  entitasId: string;
  userEmail: string;
  waktu: string;                 // ISO datetime
  fieldDiubah: string;           // mis. "member_ids", "manager_id", atau "Penilaian dibuat"
  nilaiLama: string | null;
  nilaiBaru: string | null;
}

export type AlasanKeluar = 'Pindah project' | 'Berhenti bekerja' | 'Project selesai';

/**
 * Riwayat penugasan karyawan di sebuah project (migrations/0017). Satu
 * karyawan bisa masuk-keluar project yang sama beberapa kali (mis. welder
 * hari ke-3 s.d. ke-11). `tanggalKeluar` null = masih aktif; anggota aktif
 * juga tercermin di `Project.memberIds`.
 */
export interface ProjectAssignment {
  id: string;
  projectId: string;
  employeeId: string;
  tanggalMasuk: string;             // YYYY-MM-DD
  tanggalKeluar: string | null;     // YYYY-MM-DD, inklusif
  alasanKeluar: AlasanKeluar | null;
  pindahKeProjectId: string | null;
  createdAt: string;
}

export type DailyReportStatus = 'Menunggu' | 'Dikonfirmasi' | 'Ditolak';

/**
 * Laporan harian yang diisi karyawan sendiri (migrations/0017). Tidak
 * disimpan di store/localStorage: diambil langsung dari Supabase per
 * halaman, karena alurnya butuh data terbaru antar-user (karyawan -> PJ).
 * Kolom *Nama hanya terisi bila diambil lewat RPC get_my_daily_reports /
 * get_review_daily_reports.
 */
export interface DailyReport {
  id: string;
  projectId: string;
  projectNama?: string;
  phaseId: string | null;
  phaseNama?: string | null;
  employeeId: string;
  employeeNama?: string;
  tanggal: string;                  // YYYY-MM-DD (WIB, ditetapkan server)
  pekerjaan: string;
  target: string;
  penanggungJawabId: string | null;
  penanggungJawabNama?: string | null;
  status: DailyReportStatus;
  bonusPoint: number;               // 0-30, diisi penanggung jawab
  nilai: number | null;             // 0-100, wajib saat Dikonfirmasi (0019)
  catatanPj: string;
  dikonfirmasiPada: string | null;
  createdAt: string;
}

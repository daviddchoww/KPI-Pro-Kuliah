export type Role = 'employee' | 'manager' | 'admin';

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

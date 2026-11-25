import type {
  AuditLog,
  Contribution,
  DailyReport,
  Employee,
  KpiAssessment,
  KpiCriteria,
  ManHourEntry,
  Project,
  ProjectAssignment,
  ProjectPhase,
  SignupRequest,
} from '@/data/types'

// Tabel Supabase pakai snake_case; fungsi di sini menerjemahkan ke/dari
// bentuk camelCase yang dipakai seluruh aplikasi (lihat data/types.ts).
// Kolom `numeric` Postgres dikembalikan PostgREST sebagai string (supaya
// presisi desimal tidak hilang), jadi selalu di-Number(...) saat dibaca.

interface EmployeeRow {
  id: string
  nama: string
  // Kosong/tidak ada untuk Karyawan: kolom ini dicabut dari SELECT mereka
  // (lihat migrations/0008) dan hanya diisi ulang untuk Admin/HR-PM.
  email?: string
  posisi: string
  departemen: string
  role: Employee['role']
  tanggal_bergabung: string | null
  auth_user_id: string | null
}

// telepon & foto_path hanya dibaca: keduanya ditulis lewat RPC update_my_phone /
// set_my_photo (migrations/0016), jadi sengaja tidak ada di employeeToRow —
// salinan lokal yang basi tidak boleh menimpa foto/telepon terbaru pemiliknya.
interface EmployeeReadRow extends EmployeeRow {
  telepon?: string | null
  foto_path?: string | null
}

export function employeeFromRow(row: EmployeeReadRow): Employee {
  return {
    id: row.id,
    nama: row.nama,
    email: row.email ?? '',
    posisi: row.posisi,
    departemen: row.departemen,
    role: row.role,
    tanggalBergabung: row.tanggal_bergabung ?? '',
    authUserId: row.auth_user_id,
    telepon: row.telepon ?? '',
    fotoPath: row.foto_path ?? null,
  }
}

export function employeeToRow(employee: Employee): EmployeeRow {
  return {
    id: employee.id,
    nama: employee.nama,
    email: employee.email,
    posisi: employee.posisi,
    departemen: employee.departemen,
    role: employee.role,
    tanggal_bergabung: employee.tanggalBergabung || null,
    auth_user_id: employee.authUserId,
  }
}

interface ProjectRow {
  id: string
  nama: string
  deskripsi: string
  status: Project['status']
  manager_id: string | null
  tanggal_mulai: string | null
  tanggal_selesai: string | null
  deadline: string | null
  quality_score: number
  team_performance: number
  issue_handling: number
  completion_rate: number
  member_ids: string[] | null
  created_at: string
}

export function projectFromRow(row: ProjectRow): Project {
  return {
    id: row.id,
    nama: row.nama,
    deskripsi: row.deskripsi,
    status: row.status,
    managerId: row.manager_id,
    tanggalMulai: row.tanggal_mulai,
    tanggalSelesai: row.tanggal_selesai,
    deadline: row.deadline,
    qualityScore: row.quality_score,
    teamPerformance: row.team_performance,
    issueHandling: row.issue_handling,
    completionRate: row.completion_rate,
    memberIds: row.member_ids ?? [],
    createdAt: row.created_at,
  }
}

export function projectToRow(project: Project): ProjectRow {
  return {
    id: project.id,
    nama: project.nama,
    deskripsi: project.deskripsi,
    status: project.status,
    manager_id: project.managerId,
    tanggal_mulai: project.tanggalMulai,
    tanggal_selesai: project.tanggalSelesai,
    deadline: project.deadline,
    quality_score: project.qualityScore,
    team_performance: project.teamPerformance,
    issue_handling: project.issueHandling,
    completion_rate: project.completionRate,
    member_ids: project.memberIds,
    created_at: project.createdAt,
  }
}

interface ProjectPhaseRow {
  id: string
  project_id: string
  nama: string
  bobot: number | string
  pic_id: string | null
  deadline: string | null
  status: ProjectPhase['status']
  progress: number
  /** Hanya dibaca: dihitung trigger database (0019), tidak pernah dikirim app. */
  nilai?: number | string | null
  jumlah_laporan_dinilai?: number
}

export function phaseFromRow(row: ProjectPhaseRow): ProjectPhase {
  return {
    id: row.id,
    projectId: row.project_id,
    nama: row.nama,
    bobot: Number(row.bobot),
    picId: row.pic_id,
    deadline: row.deadline,
    status: row.status,
    progress: row.progress,
    nilai: row.nilai === null || row.nilai === undefined ? null : Number(row.nilai),
    jumlahLaporanDinilai: Number(row.jumlah_laporan_dinilai ?? 0),
  }
}

export function phaseToRow(phase: ProjectPhase): ProjectPhaseRow {
  return {
    id: phase.id,
    project_id: phase.projectId,
    nama: phase.nama,
    bobot: phase.bobot,
    pic_id: phase.picId,
    deadline: phase.deadline,
    status: phase.status,
    progress: phase.progress,
  }
}

interface ManHourRow {
  id: string
  project_id: string
  employee_id: string
  tanggal: string
  jam: number | string
  keterangan: string
}

export function manHourFromRow(row: ManHourRow): ManHourEntry {
  return {
    id: row.id,
    projectId: row.project_id,
    employeeId: row.employee_id,
    tanggal: row.tanggal,
    jam: Number(row.jam),
    keterangan: row.keterangan,
  }
}

export function manHourToRow(entry: ManHourEntry): ManHourRow {
  return {
    id: entry.id,
    project_id: entry.projectId,
    employee_id: entry.employeeId,
    tanggal: entry.tanggal,
    jam: entry.jam,
    keterangan: entry.keterangan,
  }
}

interface ContributionRow {
  id: string
  project_id: string
  employee_id: string
  persentase: number | string
}

export function contributionFromRow(row: ContributionRow): Contribution {
  return {
    id: row.id,
    projectId: row.project_id,
    employeeId: row.employee_id,
    persentase: Number(row.persentase),
  }
}

export function contributionToRow(contribution: Contribution): ContributionRow {
  return {
    id: contribution.id,
    project_id: contribution.projectId,
    employee_id: contribution.employeeId,
    persentase: contribution.persentase,
  }
}

interface KpiCriteriaRow {
  id: string
  nama: string
  deskripsi: string
  tipe: KpiCriteria['tipe']
  skor_maks: number
  aktif: boolean
  urutan: number
}

export function criteriaFromRow(row: KpiCriteriaRow): KpiCriteria {
  return {
    id: row.id,
    nama: row.nama,
    deskripsi: row.deskripsi,
    tipe: row.tipe,
    skorMaks: 100,
    aktif: row.aktif,
    urutan: row.urutan,
  }
}

export function criteriaToRow(criteria: KpiCriteria): KpiCriteriaRow {
  return {
    id: criteria.id,
    nama: criteria.nama,
    deskripsi: criteria.deskripsi,
    tipe: criteria.tipe,
    skor_maks: criteria.skorMaks,
    aktif: criteria.aktif,
    urutan: criteria.urutan,
  }
}

interface KpiAssessmentRow {
  id: string
  employee_id: string
  penilai_id: string
  periode: string
  project_id: string | null
  scores: KpiAssessment['scores']
  total_score: number | string
  rating: KpiAssessment['rating']
  strength: string
  weakness: string
  recommendation: string
  created_at: string
}

export function assessmentFromRow(row: KpiAssessmentRow): KpiAssessment {
  return {
    id: row.id,
    employeeId: row.employee_id,
    penilaiId: row.penilai_id,
    periode: row.periode,
    projectId: row.project_id,
    scores: row.scores,
    totalScore: Number(row.total_score),
    rating: row.rating,
    strength: row.strength,
    weakness: row.weakness,
    recommendation: row.recommendation,
    createdAt: row.created_at,
  }
}

export function assessmentToRow(assessment: KpiAssessment): KpiAssessmentRow {
  return {
    id: assessment.id,
    employee_id: assessment.employeeId,
    penilai_id: assessment.penilaiId,
    periode: assessment.periode,
    project_id: assessment.projectId,
    scores: assessment.scores,
    total_score: assessment.totalScore,
    rating: assessment.rating,
    strength: assessment.strength,
    weakness: assessment.weakness,
    recommendation: assessment.recommendation,
    created_at: assessment.createdAt,
  }
}

interface AuditLogRow {
  id: string
  entitas: AuditLog['entitas']
  entitas_id: string
  user_email?: string // disembunyikan dari Karyawan, lihat migrations/0008
  waktu: string
  field_diubah: string
  nilai_lama: string | null
  nilai_baru: string | null
}

export function auditLogFromRow(row: AuditLogRow): AuditLog {
  return {
    id: row.id,
    entitas: row.entitas,
    entitasId: row.entitas_id,
    userEmail: row.user_email ?? '',
    waktu: row.waktu,
    fieldDiubah: row.field_diubah,
    nilaiLama: row.nilai_lama,
    nilaiBaru: row.nilai_baru,
  }
}

interface SignupRequestRow {
  id: string
  auth_user_id: string
  email: string
  nama: string
  matched_employee_id: string | null
  created_at: string
}

export function signupRequestFromRow(row: SignupRequestRow): SignupRequest {
  return {
    id: row.id,
    authUserId: row.auth_user_id,
    email: row.email,
    nama: row.nama,
    matchedEmployeeId: row.matched_employee_id,
    createdAt: row.created_at,
  }
}

interface AssignmentRow {
  id: string
  project_id: string
  employee_id: string
  tanggal_masuk: string
  tanggal_keluar: string | null
  alasan_keluar: ProjectAssignment['alasanKeluar']
  pindah_ke_project_id: string | null
  created_at?: string
}

export function assignmentFromRow(row: AssignmentRow): ProjectAssignment {
  return {
    id: row.id,
    projectId: row.project_id,
    employeeId: row.employee_id,
    tanggalMasuk: row.tanggal_masuk,
    tanggalKeluar: row.tanggal_keluar,
    alasanKeluar: row.alasan_keluar,
    pindahKeProjectId: row.pindah_ke_project_id,
    createdAt: row.created_at ?? new Date().toISOString(),
  }
}

export function assignmentToRow(a: ProjectAssignment): AssignmentRow {
  return {
    id: a.id,
    project_id: a.projectId,
    employee_id: a.employeeId,
    tanggal_masuk: a.tanggalMasuk,
    tanggal_keluar: a.tanggalKeluar,
    alasan_keluar: a.alasanKeluar,
    pindah_ke_project_id: a.pindahKeProjectId,
  }
}

/** Baris tabel daily_reports, atau hasil RPC get_my/review_daily_reports (+ kolom *_nama). */
export interface DailyReportRow {
  id: string
  project_id: string
  project_nama?: string
  phase_id: string | null
  phase_nama?: string | null
  employee_id: string
  employee_nama?: string
  tanggal: string
  pekerjaan: string
  target: string
  penanggung_jawab_id: string | null
  penanggung_jawab_nama?: string | null
  status: DailyReport['status']
  bonus_point: number
  nilai?: number | null
  catatan_pj: string | null
  dikonfirmasi_pada: string | null
  created_at: string
}

export function dailyReportFromRow(row: DailyReportRow): DailyReport {
  return {
    id: row.id,
    projectId: row.project_id,
    projectNama: row.project_nama,
    phaseId: row.phase_id,
    phaseNama: row.phase_nama,
    employeeId: row.employee_id,
    employeeNama: row.employee_nama,
    tanggal: row.tanggal,
    pekerjaan: row.pekerjaan,
    target: row.target,
    penanggungJawabId: row.penanggung_jawab_id,
    penanggungJawabNama: row.penanggung_jawab_nama,
    status: row.status,
    bonusPoint: Number(row.bonus_point ?? 0),
    nilai: row.nilai === null || row.nilai === undefined ? null : Number(row.nilai),
    catatanPj: row.catatan_pj ?? '',
    dikonfirmasiPada: row.dikonfirmasi_pada,
    createdAt: row.created_at,
  }
}

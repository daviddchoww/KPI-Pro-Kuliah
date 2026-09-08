import type {
  AuditLog,
  Contribution,
  Employee,
  Expense,
  KpiAssessment,
  KpiCriteria,
  Project,
  ProjectPhase,
} from '@/data/types'

// Tabel Supabase pakai snake_case; fungsi di sini menerjemahkan ke/dari
// bentuk camelCase yang dipakai seluruh aplikasi (lihat data/types.ts).
// Kolom `numeric` Postgres dikembalikan PostgREST sebagai string (supaya
// presisi desimal tidak hilang), jadi selalu di-Number(...) saat dibaca.

interface EmployeeRow {
  id: string
  nama: string
  email: string
  posisi: string
  departemen: string
  role: Employee['role']
  tanggal_bergabung: string | null
}

export function employeeFromRow(row: EmployeeRow): Employee {
  return {
    id: row.id,
    nama: row.nama,
    email: row.email,
    posisi: row.posisi,
    departemen: row.departemen,
    role: row.role,
    tanggalBergabung: row.tanggal_bergabung ?? '',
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
  budget: number | string
  budget_terpakai: number | string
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
    budget: Number(row.budget),
    budgetTerpakai: Number(row.budget_terpakai),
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
    budget: project.budget,
    budget_terpakai: project.budgetTerpakai,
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

interface ExpenseRow {
  id: string
  project_id: string
  tanggal: string
  nominal: number | string
  kategori: Expense['kategori']
  dilaporkan_oleh: string
  keterangan: string
}

export function expenseFromRow(row: ExpenseRow): Expense {
  return {
    id: row.id,
    projectId: row.project_id,
    tanggal: row.tanggal,
    nominal: Number(row.nominal),
    kategori: row.kategori,
    dilaporkanOleh: row.dilaporkan_oleh,
    keterangan: row.keterangan,
  }
}

export function expenseToRow(expense: Expense): ExpenseRow {
  return {
    id: expense.id,
    project_id: expense.projectId,
    tanggal: expense.tanggal,
    nominal: expense.nominal,
    kategori: expense.kategori,
    dilaporkan_oleh: expense.dilaporkanOleh,
    keterangan: expense.keterangan,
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
  user_email: string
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
    userEmail: row.user_email,
    waktu: row.waktu,
    fieldDiubah: row.field_diubah,
    nilaiLama: row.nilai_lama,
    nilaiBaru: row.nilai_baru,
  }
}

export function auditLogToRow(log: AuditLog): AuditLogRow {
  return {
    id: log.id,
    entitas: log.entitas,
    entitas_id: log.entitasId,
    user_email: log.userEmail,
    waktu: log.waktu,
    field_diubah: log.fieldDiubah,
    nilai_lama: log.nilaiLama,
    nilai_baru: log.nilaiBaru,
  }
}

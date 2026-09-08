import { supabase } from '@/lib/supabaseClient'
import { toErrorMessage } from '@/lib/supabaseError'
import { seedData, type SeedData } from '@/data/seed'
import {
  assessmentFromRow,
  assessmentToRow,
  auditLogFromRow,
  auditLogToRow,
  contributionFromRow,
  contributionToRow,
  criteriaFromRow,
  criteriaToRow,
  employeeFromRow,
  employeeToRow,
  expenseFromRow,
  expenseToRow,
  phaseFromRow,
  phaseToRow,
  projectFromRow,
  projectToRow,
} from '@/data/supabaseMappers'

export interface BootstrapResult {
  status: 'online' | 'offline'
  /** `null` berarti: pakai saja data lokal yang sudah ada di store. */
  data: SeedData | null
  message: string | null
}

// Urutan insert mengikuti dependensi foreign key (employees & kriteria dulu,
// baru projects, baru entitas yang mereferensikan project/employee).
async function uploadAll(data: SeedData): Promise<void> {
  const steps: [string, unknown[]][] = [
    ['employees', data.employees.map(employeeToRow)],
    ['kpi_criteria', data.criteria.map(criteriaToRow)],
    ['projects', data.projects.map(projectToRow)],
    ['project_phases', data.phases.map(phaseToRow)],
    ['expenses', data.expenses.map(expenseToRow)],
    ['contributions', data.contributions.map(contributionToRow)],
    ['kpi_assessments', data.assessments.map(assessmentToRow)],
    ['audit_log', data.auditLog.map(auditLogToRow)],
  ]

  for (const [table, rows] of steps) {
    if (rows.length === 0) continue
    const { error } = await supabase.from(table).insert(rows as never)
    if (error) throw error
  }
}

async function fetchAllData(): Promise<SeedData> {
  const [
    employees,
    projects,
    phases,
    expenses,
    contributions,
    criteria,
    assessments,
    auditLog,
  ] = await Promise.all([
    supabase.from('employees').select('*'),
    supabase.from('projects').select('*'),
    supabase.from('project_phases').select('*'),
    supabase.from('expenses').select('*'),
    supabase.from('contributions').select('*'),
    supabase.from('kpi_criteria').select('*'),
    supabase.from('kpi_assessments').select('*'),
    supabase.from('audit_log').select('*'),
  ])

  // Satu tabel gagal = skema belum lengkap; jangan diam-diam tampilkan data
  // separuh, lempar saja supaya pemanggil bisa jatuh ke mode offline.
  for (const result of [
    employees,
    projects,
    phases,
    expenses,
    contributions,
    criteria,
    assessments,
    auditLog,
  ]) {
    if (result.error) throw result.error
  }

  return {
    employees: (employees.data ?? []).map(employeeFromRow),
    projects: (projects.data ?? []).map(projectFromRow),
    phases: (phases.data ?? []).map(phaseFromRow),
    expenses: (expenses.data ?? []).map(expenseFromRow),
    contributions: (contributions.data ?? []).map(contributionFromRow),
    criteria: (criteria.data ?? []).map(criteriaFromRow),
    assessments: (assessments.data ?? []).map(assessmentFromRow),
    auditLog: (auditLog.data ?? []).map(auditLogFromRow),
  }
}

let loadPromise: Promise<BootstrapResult> | null = null

async function run(localData: SeedData): Promise<BootstrapResult> {
  try {
    const remote = await fetchAllData()
    if (remote.employees.length > 0) {
      return { status: 'online', data: remote, message: null }
    }

    // Database masih kosong (baru dibuat). Yang diunggah adalah data lokal
    // saat ini — pada kunjungan pertama isinya seed, tapi kalau user sempat
    // bekerja offline, justru pekerjaan itulah yang naik, bukan seed polos.
    const initial = localData.employees.length > 0 ? localData : seedData()
    await uploadAll(initial)
    return { status: 'online', data: initial, message: null }
  } catch (error) {
    const message = toErrorMessage(error)
    console.error('[supabase] Gagal memuat data, memakai salinan lokal:', message)
    return { status: 'offline', data: null, message }
  }
}

/**
 * Ambil semua data dari Supabase. Kalau Supabase tidak bisa dihubungi (atau
 * skemanya belum dibuat — lihat supabase/migrations/), aplikasi tetap jalan
 * memakai salinan localStorage dan statusnya dilaporkan ke user lewat banner,
 * bukan cuma ke console.
 *
 * Di-cache jadi satu promise supaya React StrictMode (yang memanggil effect
 * dua kali di development) tidak memicu upload seed dua kali.
 */
export function loadInitialData(localData: SeedData): Promise<BootstrapResult> {
  if (!loadPromise) {
    loadPromise = run(localData)
  }
  return loadPromise
}

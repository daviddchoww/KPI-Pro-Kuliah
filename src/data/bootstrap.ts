import { useKpiStore } from '@/data/store'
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
  manHourFromRow,
  manHourToRow,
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
    ['man_hours', data.manHours.map(manHourToRow)],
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
    manHours,
    contributions,
    criteria,
    assessments,
    auditLog,
  ] = await Promise.all([
    supabase.from('employees').select('*'),
    supabase.from('projects').select('*'),
    supabase.from('project_phases').select('*'),
    supabase.from('man_hours').select('*'),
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
    manHours,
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
    manHours: (manHours.data ?? []).map(manHourFromRow),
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

// Urutan hapus adalah kebalikan dari `uploadAll`: anak sebelum induk, supaya
// tidak melanggar foreign key terlepas dari aturan ON DELETE tiap tabel.
const TABLES_CHILD_FIRST = [
  'audit_log',
  'kpi_assessments',
  'contributions',
  'man_hours',
  'project_phases',
  'projects',
  'kpi_criteria',
  'employees',
] as const

async function clearAllTables(): Promise<void> {
  for (const table of TABLES_CHILD_FIRST) {
    // `id` selalu NOT NULL, jadi filter ini cocok untuk seluruh baris.
    const { error } = await supabase.from(table).delete().not('id', 'is', null)
    if (error) throw error
  }
}

/**
 * Reset total: kembalikan store lokal ke seed dan samakan Supabase (kosongkan
 * lalu isi ulang dengan seed yang sama). Dipakai oleh tombol "Reset ke Data
 * Awal" di Sidebar. Reset lokal dilakukan dulu secara optimistik — kalaupun
 * bagian remote gagal, aplikasi tetap konsisten dengan seed di browser ini,
 * dan pengguna tinggal menekan tombolnya lagi untuk mengulang bagian remote.
 */
export async function resetAllData(): Promise<{ ok: boolean; message: string | null }> {
  const fresh = seedData()
  useKpiStore.setState({ ...fresh, syncQueue: [] })

  try {
    await clearAllTables()
    await uploadAll(fresh)
    useKpiStore.getState().setSyncStatus('online', null)
    return { ok: true, message: null }
  } catch (error) {
    const message = toErrorMessage(error)
    console.error('[supabase] Gagal mereset data remote:', message)
    useKpiStore.getState().setSyncStatus('error', message)
    return { ok: false, message }
  }
}

import { useCallback, useEffect, useState } from 'react'
import { dailyReportFromRow, type DailyReportRow } from '@/data/supabaseMappers'
import type { DailyReport, DailyReportStatus, Role } from '@/data/types'
import { supabase } from '@/lib/supabaseClient'
import { toErrorMessage } from '@/lib/supabaseError'

// Laporan harian (migrations/0017) sengaja TIDAK lewat store/localStorage:
// isinya ditulis karyawan lalu diputuskan penanggung jawab di perangkat lain,
// jadi selalu dibaca langsung dari Supabase. Aturan siapa boleh apa ditegakkan
// trigger guard_daily_report; fungsi di sini cuma meneruskan pesannya.

export type Result<T = void> = { ok: true; data: T } | { ok: false; message: string }

function fail(error: unknown): { ok: false; message: string } {
  return { ok: false, message: toErrorMessage(error) }
}

/** Tanggal hari ini di WIB (Batam), format YYYY-MM-DD — sama dengan today_wib() di DB. */
export function todayWib(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export interface ActiveProject {
  projectId: string
  nama: string
  status: string
  tanggalMasuk: string
}

export interface ReportPhase {
  id: string
  projectId: string
  nama: string
  status: string
}

export interface Reviewer {
  id: string
  nama: string
  role: Role
  posisi: string
}

export interface ReportFormContext {
  projects: ActiveProject[]
  phases: ReportPhase[]
  reviewers: Reviewer[]
}

export async function fetchReportFormContext(): Promise<Result<ReportFormContext>> {
  const [projects, phases, reviewers] = await Promise.all([
    supabase.rpc('get_my_active_projects'),
    supabase.rpc('get_my_report_phases'),
    supabase.rpc('get_report_reviewers'),
  ])
  const error = projects.error ?? phases.error ?? reviewers.error
  if (error) return fail(error)
  return {
    ok: true,
    data: {
      projects: ((projects.data ?? []) as {
        project_id: string
        nama: string
        status: string
        tanggal_masuk: string
      }[]).map((r) => ({ projectId: r.project_id, nama: r.nama, status: r.status, tanggalMasuk: r.tanggal_masuk })),
      phases: ((phases.data ?? []) as { id: string; project_id: string; nama: string; status: string }[]).map(
        (r) => ({ id: r.id, projectId: r.project_id, nama: r.nama, status: r.status }),
      ),
      reviewers: (reviewers.data ?? []) as Reviewer[],
    },
  }
}

export async function fetchMyReports(from: string, to: string): Promise<Result<DailyReport[]>> {
  const { data, error } = await supabase.rpc('get_my_daily_reports', { p_from: from, p_to: to })
  if (error) return fail(error)
  return { ok: true, data: ((data ?? []) as DailyReportRow[]).map(dailyReportFromRow) }
}

/** Laporan yang menunjuk saya sebagai penanggung jawab. `all` (khusus Admin) = semua laporan. */
export async function fetchReviewReports(
  from: string,
  to: string,
  all = false,
): Promise<Result<DailyReport[]>> {
  const { data, error } = await supabase.rpc('get_review_daily_reports', {
    p_from: from,
    p_to: to,
    p_all: all,
  })
  if (error) return fail(error)
  return { ok: true, data: ((data ?? []) as DailyReportRow[]).map(dailyReportFromRow) }
}

/** Untuk Admin & HR/PM di halaman project (nama diisi dari store oleh pemanggil). */
export async function fetchProjectReports(
  projectId: string,
  from: string,
  to: string,
): Promise<Result<DailyReport[]>> {
  const { data, error } = await supabase
    .from('daily_reports')
    .select('*')
    .eq('project_id', projectId)
    .gte('tanggal', from)
    .lte('tanggal', to)
    .order('tanggal', { ascending: false })
    .order('created_at', { ascending: true })
  if (error) return fail(error)
  return { ok: true, data: ((data ?? []) as DailyReportRow[]).map(dailyReportFromRow) }
}

export interface ReportInput {
  projectId: string
  phaseId: string
  pekerjaan: string
  target: string
  penanggungJawabId: string
}

export async function createReport(employeeId: string, input: ReportInput): Promise<Result> {
  // tanggal, status & bonus ditetapkan server (hari ini WIB, Menunggu, 0).
  const { error } = await supabase.from('daily_reports').insert({
    project_id: input.projectId,
    phase_id: input.phaseId,
    employee_id: employeeId,
    pekerjaan: input.pekerjaan.trim(),
    target: input.target.trim(),
    penanggung_jawab_id: input.penanggungJawabId,
  })
  return error ? fail(error) : { ok: true, data: undefined }
}

/** Ubah isi laporan sendiri. Laporan yang ditolak otomatis dikirim ulang (Menunggu). */
export async function updateReport(
  id: string,
  input: Omit<ReportInput, 'projectId'>,
): Promise<Result> {
  const { error } = await supabase
    .from('daily_reports')
    .update({
      phase_id: input.phaseId,
      pekerjaan: input.pekerjaan.trim(),
      target: input.target.trim(),
      penanggung_jawab_id: input.penanggungJawabId,
    })
    .eq('id', id)
  return error ? fail(error) : { ok: true, data: undefined }
}

export async function deleteReport(id: string): Promise<Result> {
  const { error } = await supabase.from('daily_reports').delete().eq('id', id)
  return error ? fail(error) : { ok: true, data: undefined }
}

export const MAX_BONUS_POINT = 30

export interface ReviewDecision {
  status: Exclude<DailyReportStatus, 'Menunggu'> | 'Menunggu'
  bonusPoint: number
  /** Wajib (0-100) bila status Dikonfirmasi; diabaikan untuk keputusan lain. */
  nilai: number | null
  catatanPj: string
}

/**
 * Keputusan penanggung jawab untuk satu atau beberapa laporan sekaligus
 * (keputusan & bonus yang sama). Mengembalikan jumlah baris yang benar-benar
 * berubah: RLS diam-diam melewati laporan yang bukan milik PJ ini.
 */
export async function reviewReports(ids: string[], decision: ReviewDecision): Promise<Result<number>> {
  if (ids.length === 0) return { ok: true, data: 0 }
  const bonus = decision.status === 'Dikonfirmasi'
    ? Math.min(MAX_BONUS_POINT, Math.max(0, Math.round(decision.bonusPoint)))
    : 0
  const nilai = decision.status === 'Dikonfirmasi' && decision.nilai !== null
    ? Math.min(100, Math.max(0, Math.round(decision.nilai)))
    : null
  const { data, error } = await supabase
    .from('daily_reports')
    .update({ status: decision.status, bonus_point: bonus, nilai, catatan_pj: decision.catatanPj.trim() })
    .in('id', ids)
    .select('id')
  if (error) return fail(error)
  return { ok: true, data: (data ?? []).length }
}

/** Ambil data async + status muat + fungsi muat ulang, untuk halaman laporan. */
export function useAsyncData<T>(loader: () => Promise<Result<T>>, deps: unknown[]) {
  const [state, setState] = useState<{ loading: boolean; data: T | null; error: string | null }>({
    loading: true,
    data: null,
    error: null,
  })
  const [tick, setTick] = useState(0)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(loader, deps)

  useEffect(() => {
    let cancelled = false
    setState((s) => ({ ...s, loading: true }))
    void load().then((result) => {
      if (cancelled) return
      setState(
        result.ok
          ? { loading: false, data: result.data, error: null }
          : { loading: false, data: null, error: result.message },
      )
    })
    return () => {
      cancelled = true
    }
  }, [load, tick])

  const reload = useCallback(() => setTick((n) => n + 1), [])
  return { ...state, reload }
}

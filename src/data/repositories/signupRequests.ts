import { format } from 'date-fns'
import { deleteAuthUser } from '@/lib/adminAuth'
import { scheduleAuditRefresh } from '@/lib/auditRefresh'
import { supabase } from '@/lib/supabaseClient'
import { toErrorMessage } from '@/lib/supabaseError'
import { useKpiStore } from '@/data/store'
import type { SignupRequest } from '@/data/types'

// Keputusan atas pendaftaran dijalankan lewat RPC (migrations/0010) supaya
// atomik dan dicek Admin di database — bukan update tabel dari browser.

export function useSignupRequests(): SignupRequest[] {
  return useKpiStore((s) => s.signupRequests)
}

export type DecisionResult = { ok: true; warning?: string } | { ok: false; message: string }

/**
 * Setujui pendaftaran. `linkEmployeeId` diisi = tautkan akun ke karyawan yang
 * sudah ada; kosong = buat karyawan baru (role Karyawan).
 */
export async function approveSignup(
  request: SignupRequest,
  linkEmployeeId: string | null,
): Promise<DecisionResult> {
  const { data, error } = await supabase.rpc('approve_signup', {
    p_request_id: request.id,
    p_link_employee_id: linkEmployeeId,
  })
  if (error) return { ok: false, message: toErrorMessage(error) }

  const employeeId = data as string
  useKpiStore.setState((s) => ({
    signupRequests: s.signupRequests.filter((r) => r.id !== request.id),
    employees: linkEmployeeId
      ? s.employees.map((e) => (e.id === linkEmployeeId ? { ...e, authUserId: request.authUserId } : e))
      : [
          ...s.employees,
          {
            id: employeeId,
            nama: request.nama,
            email: request.email,
            posisi: '',
            departemen: '',
            role: 'employee',
            tanggalBergabung: format(new Date(), 'yyyy-MM-dd'),
            authUserId: request.authUserId,
          },
        ],
  }))
  scheduleAuditRefresh()
  return { ok: true }
}

/** Tolak pendaftaran sekaligus hapus akun Auth-nya. */
export async function rejectSignup(request: SignupRequest): Promise<DecisionResult> {
  const { error } = await supabase.rpc('reject_signup', { p_request_id: request.id })
  if (error) return { ok: false, message: toErrorMessage(error) }

  useKpiStore.setState((s) => ({
    signupRequests: s.signupRequests.filter((r) => r.id !== request.id),
  }))

  const removed = await deleteAuthUser(request.authUserId)
  return removed.ok
    ? { ok: true }
    : { ok: true, warning: `Pendaftaran ditolak, tetapi akun login-nya gagal dihapus: ${removed.message}` }
}

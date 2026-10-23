import type { Role } from '@/data/types'
import { supabase } from '@/lib/supabaseClient'
import { toErrorMessage } from '@/lib/supabaseError'

export type AuthResult = { ok: true } | { ok: false; message: string }

export async function signIn(email: string, password: string): Promise<AuthResult> {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { ok: false, message: toErrorMessage(error) }
  return { ok: true }
}

/**
 * `nama` dikirim lewat user metadata dan dibaca oleh trigger Postgres
 * `handle_new_auth_user` (lihat supabase/migrations/0004_auth_roles.sql) saat
 * membuat baris `employees` baru untuk akun yang emailnya belum terdaftar.
 */
export async function signUp(nama: string, email: string, password: string): Promise<AuthResult> {
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { nama } },
  })
  if (error) return { ok: false, message: toErrorMessage(error) }
  return { ok: true }
}

/**
 * Role akun yang sedang login, langsung dari database (fungsi
 * current_employee_role, lihat migrations/0004). `null` = tidak punya baris
 * employees (mis. ditolak Admin). `'error'` = gagal dihubungi.
 */
export async function fetchAccessRole(): Promise<Role | null | 'error'> {
  const { data, error } = await supabase.rpc('current_employee_role')
  if (error) {
    console.error('[supabase] Gagal memeriksa role:', toErrorMessage(error))
    return 'error'
  }
  return (data as Role | null) ?? null
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut()
}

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
 * Status akses akun yang sedang login, langsung dari database (fungsi
 * my_access_status, lihat migrations/0010): role-nya kalau sudah anggota,
 * `'pending'` kalau masih di antrean Sign Up, `null` kalau tidak terdaftar /
 * ditolak, `'error'` kalau gagal dihubungi.
 */
export async function fetchAccessRole(): Promise<Role | 'pending' | null | 'error'> {
  const { data, error } = await supabase.rpc('my_access_status')
  if (error) {
    console.error('[supabase] Gagal memeriksa akses:', toErrorMessage(error))
    return 'error'
  }
  return (data as Role | 'pending' | null) ?? null
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut()
}

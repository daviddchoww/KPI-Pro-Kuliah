import { supabase } from '@/lib/supabaseClient'
import { toErrorMessage } from '@/lib/supabaseError'

/**
 * Hapus akun Supabase Auth lewat Edge Function `delete-auth-user` (butuh
 * service role, jadi tidak bisa dari browser langsung). Hanya berhasil untuk
 * Admin dan untuk akun yang sudah tidak punya baris employees.
 */
export async function deleteAuthUser(authUserId: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const { data, error } = await supabase.functions.invoke('delete-auth-user', {
    body: { authUserId },
  })
  if (error) {
    // FunctionsHttpError menyimpan body respons di `context`.
    let message = toErrorMessage(error)
    try {
      const body = await (error as { context?: Response }).context?.json()
      if (body?.error) message = body.error
    } catch {
      // body bukan JSON — pakai pesan bawaan
    }
    console.error('[supabase] Gagal menghapus akun login:', message)
    return { ok: false, message }
  }
  return data?.ok ? { ok: true } : { ok: false, message: 'Respons tidak dikenali' }
}

// Edge Function: hapus akun Supabase Auth milik karyawan yang dihapus / pendaftar
// yang ditolak. Butuh service role (tidak boleh ada di browser), jadi dijalankan
// di server. Pengaman:
// - Pemanggil wajib login sebagai Admin (dicek lewat RPC is_admin dengan JWT-nya).
// - Admin tidak bisa menghapus akunnya sendiri.
// - Hanya akun yang sudah TIDAK punya baris employees yang boleh dihapus, supaya
//   salah klik tidak bisa menghapus akun karyawan yang masih aktif.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS })
  if (req.method !== 'POST') return json(405, { error: 'Method tidak didukung' })

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) return json(401, { error: 'Harus login' })

  const url = Deno.env.get('SUPABASE_URL')!
  const userClient = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  })

  const { data: userData, error: userError } = await userClient.auth.getUser()
  if (userError || !userData.user) return json(401, { error: 'Sesi tidak valid' })

  const { data: isAdmin, error: adminError } = await userClient.rpc('is_admin')
  if (adminError || isAdmin !== true) return json(403, { error: 'Hanya Admin yang boleh menghapus akun' })

  let authUserId: unknown
  try {
    authUserId = (await req.json()).authUserId
  } catch {
    return json(400, { error: 'Body harus JSON' })
  }
  if (typeof authUserId !== 'string' || !UUID_RE.test(authUserId)) {
    return json(400, { error: 'authUserId tidak valid' })
  }
  if (authUserId === userData.user.id) {
    return json(400, { error: 'Tidak bisa menghapus akun sendiri' })
  }

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

  const { count, error: countError } = await admin
    .from('employees')
    .select('id', { count: 'exact', head: true })
    .eq('auth_user_id', authUserId)
  if (countError) return json(500, { error: countError.message })
  if ((count ?? 0) > 0) {
    return json(409, { error: 'Akun ini masih tertaut ke karyawan aktif' })
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(authUserId)
  if (deleteError && !/not found/i.test(deleteError.message)) {
    return json(500, { error: deleteError.message })
  }
  return json(200, { ok: true })
})

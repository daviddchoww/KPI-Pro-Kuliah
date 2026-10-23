import { useKpiStore } from '@/data/store'
import { auditLogFromRow } from '@/data/supabaseMappers'
import { supabase } from '@/lib/supabaseClient'

// Audit log sekarang ditulis trigger database (migrations/0013), bukan dari
// browser. Setelah setiap tulisan yang berhasil, riwayatnya diambil ulang
// supaya kartu "Riwayat Perubahan" ikut terbarui. Ditunda sebentar supaya
// beberapa tulisan beruntun (mis. project + audit cascade) cukup satu fetch.
const REFRESH_DELAY_MS = 800
let timer: ReturnType<typeof setTimeout> | null = null

export const AUDIT_PUBLIC_COLUMNS =
  'id, entitas, entitas_id, waktu, field_diubah, nilai_lama, nilai_baru'

async function refreshAuditLog(): Promise<void> {
  const [logs, emails] = await Promise.all([
    supabase.from('audit_log').select(AUDIT_PUBLIC_COLUMNS),
    supabase.rpc('get_audit_user_emails'),
  ])
  if (logs.error || emails.error) return

  const emailById = new Map(
    ((emails.data ?? []) as { id: string; user_email: string }[]).map((r) => [r.id, r.user_email]),
  )
  useKpiStore.setState({
    auditLog: (logs.data ?? []).map((row) =>
      auditLogFromRow({ ...row, user_email: emailById.get(row.id) }),
    ),
  })
}

export function scheduleAuditRefresh(): void {
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    timer = null
    void refreshAuditLog()
  }, REFRESH_DELAY_MS)
}

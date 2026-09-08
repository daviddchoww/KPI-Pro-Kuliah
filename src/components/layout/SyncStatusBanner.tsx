import { useState } from 'react'
import { AlertTriangle, CloudOff, X } from 'lucide-react'
import { useKpiStore } from '@/data/store'

/**
 * Aplikasi tidak punya sistem toast. Banner ini satu-satunya tempat user
 * diberi tahu kalau perubahannya belum sampai ke Supabase — tanpa itu, gagal
 * simpan terlihat persis sama dengan berhasil simpan.
 */
export function SyncStatusBanner() {
  const status = useKpiStore((s) => s.syncStatus)
  const message = useKpiStore((s) => s.syncMessage)
  const [dismissed, setDismissed] = useState(false)

  if (status === 'online' || dismissed) return null

  const offline = status === 'offline'
  const Icon = offline ? CloudOff : AlertTriangle

  return (
    <div
      role="status"
      className="mb-6 flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4"
    >
      <Icon className="mt-0.5 size-5 shrink-0 text-warning-foreground" />

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-warning-foreground">
          {offline
            ? 'Database tidak bisa dihubungi — bekerja dari salinan lokal'
            : 'Sebagian perubahan belum tersimpan ke database'}
        </p>
        <p className="mt-1 text-sm text-warning-foreground/80">
          {offline
            ? 'Perubahan Anda tersimpan di browser ini saja dan belum tersinkron ke perangkat lain. Jalankan skrip di supabase/migrations/ bila skema database belum dibuat.'
            : 'Perubahan tetap tersimpan di browser ini, tapi gagal dikirim ke server.'}
        </p>
        {message && (
          <p className="mt-2 break-words font-mono text-xs text-warning-foreground/70">{message}</p>
        )}
      </div>

      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Tutup pemberitahuan"
        className="shrink-0 rounded-md p-1 text-warning-foreground/70 transition-colors hover:bg-warning/20 hover:text-warning-foreground"
      >
        <X className="size-4" />
      </button>
    </div>
  )
}

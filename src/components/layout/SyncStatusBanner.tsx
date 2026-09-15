import { useState } from 'react'
import { AlertTriangle, CloudOff, RefreshCw, X } from 'lucide-react'
import { useKpiStore } from '@/data/store'
import { cn } from '@/lib/cn'
import { retryPendingSync } from '@/lib/supabaseSync'

/**
 * Aplikasi tidak punya sistem toast. Banner ini satu-satunya tempat user
 * diberi tahu kalau perubahannya belum sampai ke Supabase — tanpa itu, gagal
 * simpan terlihat persis sama dengan berhasil simpan.
 */
export function SyncStatusBanner() {
  const status = useKpiStore((s) => s.syncStatus)
  const message = useKpiStore((s) => s.syncMessage)
  const pendingCount = useKpiStore((s) => s.syncQueue.length)
  const [dismissed, setDismissed] = useState(false)
  const [retrying, setRetrying] = useState(false)

  if (status === 'online' || dismissed) return null

  const offline = status === 'offline'
  const Icon = offline ? CloudOff : AlertTriangle

  async function handleRetry() {
    setRetrying(true)
    await retryPendingSync()
    setRetrying(false)
  }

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
        {pendingCount > 0 && (
          <p className="mt-1 text-sm font-medium text-warning-foreground">
            {pendingCount} perubahan menunggu dikirim ulang.
          </p>
        )}
        {message && (
          <p className="mt-2 break-words font-mono text-xs text-warning-foreground/70">{message}</p>
        )}

        {pendingCount > 0 && (
          <button
            type="button"
            onClick={handleRetry}
            disabled={retrying}
            className="mt-3 inline-flex items-center gap-2 rounded-md border border-warning/40 bg-surface px-3 py-1.5 text-sm font-medium text-warning-foreground transition-colors hover:bg-warning/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={cn('size-4', retrying && 'animate-spin')} />
            {retrying ? 'Mencoba kirim ulang…' : 'Coba Kirim Ulang'}
          </button>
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

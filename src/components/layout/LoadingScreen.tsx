import { BarChart3, Check, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ProgressBar } from '@/components/common/ProgressBar'
import { APP_NAME } from '@/constants/brand'
import { useLoadProgress } from '@/data/bootstrap'
import { cn } from '@/lib/cn'

export type LoadingStage = 'session' | 'access' | 'data'

const STAGES: { key: LoadingStage; label: string }[] = [
  { key: 'session', label: 'Memeriksa sesi login' },
  { key: 'access', label: 'Memeriksa hak akses akun' },
  { key: 'data', label: 'Mengambil data' },
]

// Lebih dari ini dianggap koneksi lambat, supaya user tahu aplikasinya tidak macet.
const SLOW_AFTER_MS = 8000

interface LoadingScreenProps {
  stage: LoadingStage
}

export function LoadingScreen({ stage }: LoadingScreenProps) {
  const { done, total, lastLabel } = useLoadProgress()
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), SLOW_AFTER_MS)
    return () => window.clearTimeout(timer)
  }, [])

  const stageIndex = STAGES.findIndex((s) => s.key === stage)
  // Sesi & hak akses masing-masing 10%, sisanya mengikuti bagian data yang selesai.
  const percent =
    stage === 'session' ? 5 : stage === 'access' ? 15 : 20 + Math.round((80 * done) / total)

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-2">
          <BarChart3 className="size-6 text-primary" />
          <span className="text-lg font-bold leading-tight text-foreground">{APP_NAME}</span>
        </div>

        <div className="flex items-baseline justify-between">
          <p className="text-sm font-medium text-foreground">Menyiapkan aplikasi…</p>
          <span className="text-sm font-semibold tabular-nums text-foreground">{percent}%</span>
        </div>
        <ProgressBar value={percent} className="mt-2" barClassName="duration-300" />

        <ol className="mt-5 space-y-3">
          {STAGES.map((s, index) => {
            const finished = index < stageIndex
            const active = index === stageIndex
            return (
              <li key={s.key} className="flex items-start gap-3 text-sm">
                <span
                  className={cn(
                    'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full',
                    finished && 'bg-primary text-primary-foreground',
                    active && 'text-primary',
                    !finished && !active && 'border border-border',
                  )}
                >
                  {finished && <Check className="size-3.5" />}
                  {active && <Loader2 className="size-5 animate-spin" />}
                </span>
                <div className="min-w-0">
                  <p className={cn(active || finished ? 'text-foreground' : 'text-muted-foreground')}>
                    {s.label}
                    {s.key === 'data' && active && (
                      <span className="tabular-nums text-muted-foreground">
                        {' '}
                        ({done}/{total})
                      </span>
                    )}
                  </p>
                  {s.key === 'data' && active && lastLabel && (
                    <p className="truncate text-xs text-muted-foreground">{lastLabel} selesai</p>
                  )}
                </div>
              </li>
            )
          })}
        </ol>

        {slow && (
          <p className="mt-5 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
            Koneksi sedang lambat, mohon tunggu sebentar. Data tetap sedang diambil.
          </p>
        )}
      </div>
    </div>
  )
}

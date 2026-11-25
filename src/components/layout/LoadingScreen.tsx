import { Anchor, Ship } from 'lucide-react'
import { useEffect, useState } from 'react'
import { BrandLogo } from '@/components/common/BrandLogo'
import { APP_NAME } from '@/constants/brand'
import { useLoadProgress } from '@/data/bootstrap'
import { cn } from '@/lib/cn'

export type LoadingStage = 'session' | 'access' | 'data'

// Judul bertema pelayaran (sesuai brand Vista Maritim), keterangan aslinya
// tetap ditampilkan di bawahnya supaya user tahu apa yang sedang terjadi.
const STAGES: { key: LoadingStage; title: string; detail: string }[] = [
  { key: 'session', title: 'Menyiapkan kapal', detail: 'Memeriksa sesi login' },
  { key: 'access', title: 'Memeriksa awak kapal', detail: 'Memeriksa hak akses akun' },
  { key: 'data', title: 'Berlayar mengambil data', detail: 'Mengambil data' },
]

// Lebih dari ini dianggap koneksi lambat, supaya user tahu aplikasinya tidak macet.
const SLOW_AFTER_MS = 8000

// Satu gelombang selebar 600 unit, digambar dua kali berturut-turut sehingga
// animasi geser -50% terlihat menyambung tanpa putus.
const WAVE_PATH =
  'M0 20 Q75 0 150 20 T300 20 T450 20 T600 20 T750 20 T900 20 T1050 20 T1200 20 V40 H0 Z'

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
  const current = STAGES[stageIndex]
  // Sesi & hak akses masing-masing 10%, sisanya mengikuti bagian data yang selesai.
  const percent =
    stage === 'session' ? 5 : stage === 'access' ? 15 : 20 + Math.round((80 * done) / total)
  // Kapal tidak pernah keluar dari jalur: 8% (pelabuhan) s.d. 84% (sebelum jangkar).
  const shipLeft = 8 + (percent / 100) * 76

  const detail =
    stage === 'data' && lastLabel ? `${lastLabel} selesai · ${done}/${total}` : current.detail

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-sidebar bg-[radial-gradient(900px_420px_at_50%_110%,rgb(45_212_191_/_0.16),transparent_70%)] px-4 text-white">
      <BrandLogo
        variant="onDark"
        className="mb-4 size-20 drop-shadow-[0_0_18px_rgba(45,212,191,0.35)]"
      />
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-sidebar-active/85">
        {APP_NAME}
      </p>

      <p className="mt-6 text-6xl font-bold tabular-nums tracking-tight sm:text-7xl">
        {percent}
        <span className="text-3xl text-sidebar-active/85 sm:text-4xl">%</span>
      </p>

      <div
        className="relative mt-8 h-32 w-full max-w-lg overflow-hidden"
        // Tepi kiri-kanan memudar supaya laut tidak terlihat seperti kotak.
        style={{
          maskImage: 'linear-gradient(to right, transparent, black 12%, black 88%, transparent)',
          WebkitMaskImage: 'linear-gradient(to right, transparent, black 12%, black 88%, transparent)',
        }}
        aria-hidden="true"
      >
        {/* Ombak belakang */}
        <svg
          className="animate-wave-slow absolute bottom-0 left-0 h-[4.5rem] w-[200%] text-sidebar-active/20"
          viewBox="0 0 1200 40"
          preserveAspectRatio="none"
        >
          <path d={WAVE_PATH} fill="currentColor" />
        </svg>

        {/* Jejak buih di belakang kapal = kemajuan yang sudah ditempuh */}
        <div
          className="absolute bottom-10 left-[8%] h-0.5 rounded-full bg-gradient-to-r from-transparent to-sidebar-active/80 transition-[width] duration-500 ease-out"
          style={{ width: `${shipLeft - 8}%` }}
        />
        <Anchor className="absolute bottom-10 right-[10%] size-5 text-sidebar-active/70" />

        <div
          className="absolute bottom-9 transition-[left] duration-500 ease-out"
          style={{ left: `${shipLeft}%` }}
        >
          <Ship className="animate-ship-bob size-10 text-white drop-shadow-[0_2px_8px_rgba(45,212,191,0.6)]" />
        </div>

        {/* Ombak depan, sedikit menutupi lambung kapal */}
        <svg
          className="animate-wave-fast absolute bottom-0 left-0 h-12 w-[200%] text-sidebar-active/30"
          viewBox="0 0 1200 40"
          preserveAspectRatio="none"
        >
          <path d={WAVE_PATH} fill="currentColor" transform="translate(-75 6)" />
        </svg>
      </div>

      <div className="mt-6 text-center" role="status" aria-live="polite">
        <p className="text-lg font-semibold">{current.title}…</p>
        <p className="mt-1 text-sm text-sidebar-muted">{detail}</p>
      </div>

      <div className="mt-5 flex items-center gap-2">
        {STAGES.map((s, index) => (
          <span
            key={s.key}
            className={cn(
              'h-1.5 rounded-full transition-all duration-500',
              index < stageIndex && 'w-6 bg-sidebar-active',
              index === stageIndex && 'w-10 bg-white',
              index > stageIndex && 'w-6 bg-white/20',
            )}
          />
        ))}
      </div>

      {slow && (
        <p className="mt-8 max-w-xs text-center text-xs text-sidebar-muted">
          Ombak sedang tinggi — koneksi agak lambat. Data tetap sedang diambil, mohon tunggu
          sebentar.
        </p>
      )}
    </div>
  )
}

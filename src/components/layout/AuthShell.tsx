import { BarChart3, ClipboardCheck, FolderKanban } from 'lucide-react'
import type { ReactNode } from 'react'
import { BrandLogo } from '@/components/common/BrandLogo'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { APP_NAME, COMPANY_NAME } from '@/constants/brand'

const HIGHLIGHTS = [
  { icon: BarChart3, title: 'Penilaian KPI terukur', text: 'Skor per kriteria hardskill & softskill, lengkap dengan riwayatnya.' },
  { icon: FolderKanban, title: 'Progress project jelas', text: 'Tahapan, tim, man-hour, dan deadline dalam satu tempat.' },
  { icon: ClipboardCheck, title: 'Laporan harian', text: 'Dikonfirmasi penanggung jawab, bonus point untuk kerja terbaik.' },
]

interface AuthShellProps {
  children: ReactNode
}

/** Kerangka halaman Login, Daftar, dan Menunggu Persetujuan. */
export function AuthShell({ children }: AuthShellProps) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Panel brand (desktop) */}
      <aside className="relative hidden overflow-hidden bg-sidebar text-sidebar-foreground lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(700px_500px_at_15%_0%,rgb(45_212_191_/_0.18),transparent_65%),radial-gradient(600px_400px_at_100%_100%,rgb(37_99_235_/_0.18),transparent_60%)]"
        />
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-56 w-full text-sidebar-active"
          viewBox="0 0 1200 220"
          preserveAspectRatio="none"
        >
          <path d="M0 120 Q150 70 300 120 T600 120 T900 120 T1200 120 V220 H0Z" fill="currentColor" opacity="0.06" />
          <path d="M0 160 Q150 120 300 160 T600 160 T900 160 T1200 160 V220 H0Z" fill="currentColor" opacity="0.08" />
          <path d="M0 195 Q150 170 300 195 T600 195 T900 195 T1200 195 V220 H0Z" fill="currentColor" opacity="0.1" />
        </svg>

        <div className="relative flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-white/[0.06] ring-1 ring-white/10">
            <BrandLogo variant="onDark" className="size-8" />
          </span>
          <div className="leading-tight">
            <p className="text-lg font-extrabold tracking-tight">{APP_NAME}</p>
            <p className="text-sm text-sidebar-muted">{COMPANY_NAME}</p>
          </div>
        </div>

        <div className="relative max-w-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sidebar-active">
            Performance Command Center
          </p>
          <h2 className="mt-4 text-4xl font-extrabold leading-[1.1] tracking-tight xl:text-5xl">
            Kinerja tim, terukur & transparan.
          </h2>
          <ul className="mt-10 space-y-5">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sidebar-active/12 text-sidebar-active ring-1 ring-inset ring-sidebar-active/25">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold">{title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-sidebar-muted">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-sidebar-muted">
          © {new Date().getFullYear()} {COMPANY_NAME}
        </p>
      </aside>

      {/* Panel form */}
      <main className="relative flex flex-col px-4 py-6 sm:px-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 lg:invisible">
            <BrandLogo className="size-9" />
            <div className="leading-tight">
              <p className="text-sm font-extrabold tracking-tight text-foreground">{APP_NAME}</p>
              <p className="text-xs text-muted-foreground">{COMPANY_NAME}</p>
            </div>
          </div>
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm animate-fade-up">{children}</div>
        </div>
      </main>
    </div>
  )
}

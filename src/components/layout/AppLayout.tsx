import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { BottomNav } from '@/components/layout/BottomNav'
import { Sidebar } from '@/components/layout/Sidebar'
import { SyncStatusBanner } from '@/components/layout/SyncStatusBanner'
import { Topbar } from '@/components/layout/Topbar'

export function AppLayout() {
  // Drawer mobile ditutup lewat onNavigate di tiap NavLink, overlay, atau Escape.
  const [mobileOpen, setMobileOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mobileOpen])

  // Kembali ke atas setiap pindah halaman.
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  return (
    <div className="flex min-h-dvh">
      <a
        href="#konten"
        className="sr-only z-[60] rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Lewati ke konten
      </a>

      <Sidebar mobileOpen={mobileOpen} onNavigate={() => setMobileOpen(false)} />

      {mobileOpen && (
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 animate-fade-in bg-slate-950/55 backdrop-blur-[2px] md:hidden"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar menuOpen={mobileOpen} onOpenMenu={() => setMobileOpen(true)} />

        <main
          id="konten"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-28 pt-6 focus:outline-none sm:px-6 md:pb-10 lg:px-8 lg:pt-8"
        >
          <SyncStatusBanner />
          <div key={pathname} className="animate-fade-up">
            <Outlet />
          </div>
        </main>
      </div>

      <BottomNav onOpenMenu={() => setMobileOpen(true)} />
    </div>
  )
}

import { useState } from 'react'
import { Menu } from 'lucide-react'
import { Outlet } from 'react-router-dom'
import { BrandLogo } from '@/components/common/BrandLogo'
import { Sidebar } from '@/components/layout/Sidebar'
import { SyncStatusBanner } from '@/components/layout/SyncStatusBanner'
import { APP_NAME } from '@/constants/brand'

export function AppLayout() {
  // Drawer ditutup lewat onNavigate di tiap NavLink dan lewat overlay — saat
  // terbuka, overlay menutupi konten sehingga tidak ada jalur navigasi lain.
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar mobileOpen={mobileOpen} onNavigate={() => setMobileOpen(false)} />

      {mobileOpen && (
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-14 items-center gap-3 border-b border-border bg-surface px-4 md:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Buka menu"
            aria-expanded={mobileOpen}
            className="rounded-md p-2 text-foreground transition-colors hover:bg-muted"
          >
            <Menu className="size-5" />
          </button>
          <BrandLogo className="size-7" />
          <span className="truncate text-sm font-bold text-foreground">{APP_NAME}</span>
        </div>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
          <SyncStatusBanner />
          <Outlet />
        </main>
      </div>
    </div>
  )
}

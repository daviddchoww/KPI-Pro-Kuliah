import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/data/authStore'
import { loadInitialData } from '@/data/bootstrap'
import { useKpiStore } from '@/data/store'
import { retryPendingSync } from '@/lib/supabaseSync'

/**
 * Gerbang sebelum AppLayout: pastikan ada sesi login dulu sebelum mencoba
 * memuat data bisnis. Urutannya penting — kalau data-load dicoba duluan
 * tanpa sesi, RLS akan menolak query itu, tapi bootstrap.ts menganggap
 * semua kegagalan fetch sebagai "offline" dan diam-diam jatuh ke localStorage
 * lama. Itu bakal jadi lubang keamanan: orang yang belum login tetap bisa
 * melihat data basi alih-alih diarahkan ke halaman Login.
 */
export function RequireAuth() {
  const location = useLocation()
  const authChecked = useAuthStore((s) => s.authChecked)
  const session = useAuthStore((s) => s.session)
  const hydrated = useKpiStore((s) => s.hydrated)

  useEffect(() => {
    if (!session) return
    const store = useKpiStore.getState()
    const { employees, projects, phases, manHours, contributions, criteria, assessments, auditLog } =
      store

    void loadInitialData({
      employees, projects, phases, manHours,
      contributions, criteria, assessments, auditLog,
    }).then((result) => {
      const { hydrate, markHydrated, setSyncStatus, syncQueue } = useKpiStore.getState()
      const hasPending = syncQueue.length > 0
      if (result.data && !hasPending) hydrate(result.data)
      else markHydrated()
      setSyncStatus(result.status, result.message)

      if (result.status === 'online' && hasPending) {
        void retryPendingSync()
      }
    })
  }, [session])

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Memeriksa sesi…
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Memuat data…
      </div>
    )
  }

  return <Outlet />
}

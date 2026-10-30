import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { LoadingScreen } from '@/components/layout/LoadingScreen'
import { PendingApprovalScreen } from '@/components/layout/PendingApprovalScreen'
import { useAuthStore } from '@/data/authStore'
import { loadInitialData } from '@/data/bootstrap'
import { useKpiStore } from '@/data/store'
import { fetchAccessRole } from '@/lib/supabaseAuth'
import { retryPendingSync } from '@/lib/supabaseSync'

/**
 * - `checking`  : sedang menanyakan role ke database.
 * - `member`    : Karyawan / HR-PM / Admin aktif -> muat data seperti biasa.
 * - `pending`   : akun Sign Up yang belum disetujui Admin.
 * - `unlisted`  : akun login tanpa baris employees (mis. ditolak/dihapus Admin).
 */
type Access = 'checking' | 'member' | 'pending' | 'unlisted'

/**
 * Gerbang sebelum AppLayout: pastikan ada sesi login dulu sebelum mencoba
 * memuat data bisnis. Urutannya penting — kalau data-load dicoba duluan
 * tanpa sesi, RLS akan menolak query itu, tapi bootstrap.ts menganggap
 * semua kegagalan fetch sebagai "offline" dan diam-diam jatuh ke localStorage
 * lama. Itu bakal jadi lubang keamanan: orang yang belum login tetap bisa
 * melihat data basi alih-alih diarahkan ke halaman Login.
 *
 * Alasan yang sama berlaku untuk akun yang belum disetujui: role dicek dulu
 * dan data sama sekali tidak dimuat, supaya mereka juga tidak jatuh ke
 * salinan localStorage. RLS (migrations/0009) tetap jadi penjaga utamanya.
 */
export function RequireAuth() {
  const location = useLocation()
  const authChecked = useAuthStore((s) => s.authChecked)
  const session = useAuthStore((s) => s.session)
  // Kunci efek pada user id, bukan objek session: session berganti tiap token
  // di-refresh dan itu tidak boleh memicu pengecekan & loading ulang.
  const userId = session?.user.id
  const hydrated = useKpiStore((s) => s.hydrated)
  const [recheckCount, setRecheckCount] = useState(0)
  // Hasil pengecekan disimpan bersama kunci (user + percobaan ke-berapa);
  // selama kuncinya belum cocok, status dianggap masih `checking`.
  const checkKey = `${userId}:${recheckCount}`
  const [result, setResult] = useState<{ key: string; access: Access } | null>(null)
  const access: Access = result?.key === checkKey ? result.access : 'checking'

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    const key = `${userId}:${recheckCount}`

    void fetchAccessRole().then((role) => {
      if (cancelled) return
      if (role === 'pending') return setResult({ key, access: 'pending' })
      if (role === null) return setResult({ key, access: 'unlisted' })
      // role sungguhan, atau 'error' (jaringan): lanjut ke alur load biasa,
      // yang sudah menangani mode offline sendiri.
      setResult({ key, access: 'member' })

      const store = useKpiStore.getState()
      const {
        employees, projects, phases, manHours, contributions, criteria, assessments, auditLog, assignments,
      } = store

      void loadInitialData({
        employees, projects, phases, manHours,
        contributions, criteria, assessments, auditLog,
        // Salinan localStorage lama (sebelum migrations/0017) belum punya kolom ini.
        assignments: assignments ?? [],
      }).then((result) => {
        const { hydrate, markHydrated, setSyncStatus, syncQueue } = useKpiStore.getState()
        const hasPending = syncQueue.length > 0
        if (result.data && !hasPending) hydrate(result.data)
        else markHydrated()
        useKpiStore.setState({ signupRequests: result.signupRequests })
        setSyncStatus(result.status, result.message)

        if (result.status === 'online' && hasPending) {
          void retryPendingSync()
        }
      })
    })

    return () => {
      cancelled = true
    }
  }, [userId, recheckCount])

  if (!authChecked) {
    return <LoadingScreen stage="session" />
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (access === 'pending' || access === 'unlisted') {
    return (
      <PendingApprovalScreen
        reason={access}
        email={session.user.email ?? ''}
        onRecheck={() => setRecheckCount((n) => n + 1)}
      />
    )
  }

  if (access === 'checking' || !hydrated) {
    return <LoadingScreen stage={access === 'checking' ? 'access' : 'data'} />
  }

  return <Outlet />
}

import { Navigate, Outlet } from 'react-router-dom'
import { usePermissions } from '@/data/authStore'

/**
 * Halaman penanggung jawab laporan harian (Admin, HR/PM, Supervisor).
 * Kenyamanan UI saja — RPC get_review_daily_reports & RLS daily_reports
 * sudah membatasi datanya (migrations/0017).
 */
export function RequireReviewer() {
  const { isReviewer } = usePermissions()
  if (!isReviewer) return <Navigate to="/laporan-harian" replace />
  return <Outlet />
}

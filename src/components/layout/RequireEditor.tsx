import { Navigate, Outlet } from 'react-router-dom'
import { usePermissions } from '@/data/authStore'

/**
 * Halaman khusus Admin & HR/PM (Projects, Karyawan, KPI, Ranking, Kriteria).
 * Karyawan yang membuka lewat URL langsung diarahkan ke Profil. Ini hanya
 * kenyamanan UI — datanya sendiri sudah ditolak RLS (migrations/0016).
 */
export function RequireEditor() {
  const { isEditor } = usePermissions()
  if (!isEditor) return <Navigate to="/laporan-harian" replace />
  return <Outlet />
}

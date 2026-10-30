import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  FolderKanban,
  LayoutGrid,
  LogOut,
  Star,
  Trophy,
  UserCircle,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Avatar } from '@/components/common/Avatar'
import { BrandLogo } from '@/components/common/BrandLogo'
import { RoleBadge } from '@/components/common/RoleBadge'
import { useCurrentEmployee, usePermissions } from '@/data/authStore'
import { cn } from '@/lib/cn'
import { useAvatarUrl } from '@/lib/profile'
import { signOut } from '@/lib/supabaseAuth'

import { APP_NAME } from '@/constants/brand'

const SIDEBAR_COLLAPSED_KEY = 'kpi-pro:sidebar-collapsed'

// access: siapa yang melihat menu ini (route-nya juga dijaga, datanya RLS).
// - editor   : Admin & HR/PM (RequireEditor)
// - reviewer : Admin, HR/PM, Supervisor (RequireReviewer)
// - assessed : yang punya dashboard KPI (semua kecuali Supervisor)
type NavAccess = 'all' | 'editor' | 'reviewer' | 'assessed'
const navItems: { label: string; to: string; icon: typeof LayoutGrid; access: NavAccess }[] = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutGrid, access: 'assessed' },
  { label: 'Laporan Harian', to: '/laporan-harian', icon: ClipboardList, access: 'all' },
  { label: 'Konfirmasi Laporan', to: '/konfirmasi-laporan', icon: ClipboardCheck, access: 'reviewer' },
  { label: 'Projects', to: '/projects', icon: FolderKanban, access: 'editor' },
  { label: 'Karyawan', to: '/karyawan', icon: Users, access: 'editor' },
  { label: 'KPI Karyawan', to: '/kpi', icon: BarChart3, access: 'editor' },
  { label: 'Ranking', to: '/ranking', icon: Trophy, access: 'editor' },
  { label: 'Kriteria KPI', to: '/kriteria', icon: Star, access: 'editor' },
  { label: 'Profil Saya', to: '/profil', icon: UserCircle, access: 'all' },
]

interface SidebarProps {
  /** Status drawer versi mobile; di md ke atas nilainya diabaikan. */
  mobileOpen: boolean
  onNavigate: () => void
}

export function Sidebar({ mobileOpen, onNavigate }: SidebarProps) {
  const navigate = useNavigate()
  const currentEmployee = useCurrentEmployee()
  const { isEditor, isReviewer, isSupervisor } = usePermissions()
  const photoUrl = useAvatarUrl(currentEmployee?.fotoPath)
  const visibleNavItems = navItems.filter((item) => {
    if (item.access === 'editor') return isEditor
    if (item.access === 'reviewer') return isReviewer
    if (item.access === 'assessed') return !isSupervisor
    return true
  })
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true'
  })

  useEffect(() => {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed))
  }, [collapsed])

  async function handleLogout() {
    onNavigate()
    await signOut()
    navigate('/login')
  }

  // Di bawah breakpoint md, sidebar jadi drawer melayang: kalau tetap statis
  // selebar 16rem, layar 375px cuma menyisakan ~7rem untuk konten. Drawer
  // selalu tampil lebar penuh (tidak ikut mode ciut) supaya labelnya terbaca.
  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-50 flex h-screen w-64 flex-col bg-sidebar text-sidebar-foreground',
        'transition-transform duration-200 md:static md:z-auto md:translate-x-0 md:transition-[width]',
        mobileOpen ? 'translate-x-0' : '-translate-x-full',
        collapsed ? 'md:w-16' : 'md:w-64',
      )}
    >
      <div className="flex h-16 items-center gap-2 px-4">
        <BrandLogo variant="onDark" className="size-8" />
        <span className={cn('text-sm font-bold leading-tight', collapsed && 'md:hidden')}>
          {APP_NAME}
        </span>
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-2">
        {visibleNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              cn(
                'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-white/10 hover:text-sidebar-foreground',
                isActive && 'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground',
              )
            }
          >
            <item.icon className="size-5 shrink-0" />
            <span className={cn(collapsed && 'md:hidden')}>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {currentEmployee && (
        <div className="border-t border-white/10 p-2">
          <NavLink
            to="/profil"
            onClick={onNavigate}
            title={collapsed ? 'Profil Saya' : undefined}
            className={cn(
              'flex items-center gap-2.5 rounded-lg p-1 transition-colors hover:bg-white/10',
              collapsed && 'md:justify-center',
            )}
          >
            <Avatar name={currentEmployee.nama} src={photoUrl} size="sm" />
            <div className={cn('min-w-0', collapsed && 'md:hidden')}>
              <p className="truncate text-sm font-medium text-sidebar-foreground">
                {currentEmployee.nama}
              </p>
              <RoleBadge role={currentEmployee.role} className="mt-0.5" />
            </div>
          </NavLink>
        </div>
      )}

      <div className="border-t border-white/10 p-2">
        <button
          type="button"
          onClick={handleLogout}
          title={collapsed ? 'Keluar' : undefined}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-white/10 hover:text-sidebar-foreground"
        >
          <LogOut className="size-5 shrink-0" />
          <span className={cn(collapsed && 'md:hidden')}>Keluar</span>
        </button>
      </div>

      {/* Tombol ciutkan hanya relevan untuk sidebar statis di desktop. */}
      <div className="hidden border-t border-white/10 p-2 md:block">
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/80 transition-colors hover:bg-white/10 hover:text-sidebar-foreground"
          aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
        >
          {collapsed ? <ChevronRight className="size-5" /> : <ChevronLeft className="size-5" />}
          {!collapsed && <span>Ciutkan</span>}
        </button>
      </div>
    </aside>
  )
}

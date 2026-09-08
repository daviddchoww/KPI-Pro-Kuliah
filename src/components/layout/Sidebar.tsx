import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  LayoutGrid,
  Star,
  Trophy,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/cn'

const SIDEBAR_COLLAPSED_KEY = 'kpi-pro:sidebar-collapsed'

const navItems = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutGrid },
  { label: 'Projects', to: '/projects', icon: FolderKanban },
  { label: 'Karyawan', to: '/karyawan', icon: Users },
  { label: 'KPI Karyawan', to: '/kpi', icon: BarChart3 },
  { label: 'Ranking', to: '/ranking', icon: Trophy },
  { label: 'Kriteria KPI', to: '/kriteria', icon: Star },
]

interface SidebarProps {
  /** Status drawer versi mobile; di md ke atas nilainya diabaikan. */
  mobileOpen: boolean
  onNavigate: () => void
}

export function Sidebar({ mobileOpen, onNavigate }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true'
  })

  useEffect(() => {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed))
  }, [collapsed])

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
        <BarChart3 className="size-6 shrink-0 text-primary" />
        <span className={cn('text-lg font-bold', collapsed && 'md:hidden')}>KPI Pro</span>
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-2">
        {navItems.map((item) => (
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

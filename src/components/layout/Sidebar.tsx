import { ChevronsLeft, ChevronsRight, LogOut } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Avatar } from '@/components/common/Avatar'
import { BrandLogo } from '@/components/common/BrandLogo'
import { RoleBadge } from '@/components/common/RoleBadge'
import { visibleNav, type NavGroup } from '@/components/layout/nav'
import { APP_NAME, COMPANY_NAME } from '@/constants/brand'
import { useCurrentEmployee, usePermissions } from '@/data/authStore'
import { cn } from '@/lib/cn'
import { useAvatarUrl } from '@/lib/profile'
import { signOut } from '@/lib/supabaseAuth'

const SIDEBAR_COLLAPSED_KEY = 'kpi-promax:sidebar-collapsed'
const GROUPS: NavGroup[] = ['Utama', 'Kelola', 'Akun']

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true'
  } catch {
    return false
  }
}

interface SidebarProps {
  /** Status drawer versi mobile; di md ke atas nilainya diabaikan. */
  mobileOpen: boolean
  onNavigate: () => void
}

export function Sidebar({ mobileOpen, onNavigate }: SidebarProps) {
  const navigate = useNavigate()
  const currentEmployee = useCurrentEmployee()
  const perms = usePermissions()
  const photoUrl = useAvatarUrl(currentEmployee?.fotoPath)
  const items = visibleNav(perms)
  const [collapsed, setCollapsed] = useState(readCollapsed)

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed))
    } catch {
      // Storage diblokir: preferensi berlaku untuk sesi ini saja.
    }
  }, [collapsed])

  async function handleLogout() {
    onNavigate()
    await signOut()
    navigate('/login')
  }

  // Di bawah md sidebar jadi drawer melayang dan selalu lebar penuh (tidak
  // ikut mode ciut) supaya labelnya terbaca.
  const hideWhenCollapsed = collapsed && 'md:hidden'

  return (
    <aside
      aria-label="Navigasi utama"
      className={cn(
        'fixed inset-y-0 left-0 z-50 flex h-dvh w-72 flex-col bg-sidebar text-sidebar-foreground shadow-overlay md:shadow-none',
        'transition-[transform,width] duration-250 ease-out md:sticky md:top-0 md:z-auto md:translate-x-0',
        mobileOpen ? 'translate-x-0' : '-translate-x-full',
        collapsed ? 'md:w-[4.5rem]' : 'md:w-64',
      )}
    >
      {/* Aksen gelombang halus di latar sidebar */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full text-sidebar-active opacity-[0.05]"
        viewBox="0 0 400 160"
        preserveAspectRatio="none"
      >
        <path d="M0 60 Q 50 30 100 60 T 200 60 T 300 60 T 400 60 V160 H0Z" fill="currentColor" />
        <path d="M0 100 Q 50 75 100 100 T 200 100 T 300 100 T 400 100 V160 H0Z" fill="currentColor" />
      </svg>

      <div className={cn('relative flex h-16 shrink-0 items-center gap-3 px-4', collapsed && 'md:justify-center md:px-0')}>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] ring-1 ring-white/10">
          <BrandLogo variant="onDark" className="size-7" />
        </span>
        <div className={cn('min-w-0 leading-tight', hideWhenCollapsed)}>
          <p className="truncate text-[15px] font-extrabold tracking-tight">{APP_NAME}</p>
          <p className="truncate text-xs text-sidebar-muted">{COMPANY_NAME}</p>
        </div>
      </div>

      <nav className="relative flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-3">
        {GROUPS.map((group) => {
          const groupItems = items.filter((item) => item.group === group)
          if (groupItems.length === 0) return null
          return (
            <div key={group}>
              <p
                className={cn(
                  'mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-sidebar-muted/80',
                  hideWhenCollapsed,
                )}
              >
                {group}
              </p>
              <ul className="flex flex-col gap-0.5">
                {groupItems.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'group relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-sidebar-muted transition-colors duration-150',
                          'hover:bg-sidebar-hover hover:text-sidebar-foreground',
                          collapsed && 'md:justify-center md:px-0',
                          isActive &&
                            'bg-sidebar-active/[0.12] text-sidebar-foreground before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-sidebar-active hover:bg-sidebar-active/[0.16]',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <item.icon
                            className={cn('size-[18px] shrink-0', isActive && 'text-sidebar-active')}
                            aria-hidden="true"
                          />
                          <span className={cn('truncate', hideWhenCollapsed)}>{item.label}</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </nav>

      <div className="relative border-t border-sidebar-border p-3">
        {currentEmployee && (
          <NavLink
            to="/profil"
            onClick={onNavigate}
            title={collapsed ? currentEmployee.nama : undefined}
            className={cn(
              'mb-1 flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-sidebar-hover',
              collapsed && 'md:justify-center md:p-1',
            )}
          >
            <Avatar name={currentEmployee.nama} src={photoUrl} size="sm" className="ring-2 ring-white/10" />
            <div className={cn('min-w-0', hideWhenCollapsed)}>
              <p className="truncate text-sm font-semibold text-sidebar-foreground">{currentEmployee.nama}</p>
              <RoleBadge role={currentEmployee.role} className="mt-0.5 bg-white/[0.08] text-sidebar-foreground ring-white/10" />
            </div>
          </NavLink>
        )}

        <div className={cn('flex gap-1', collapsed && 'md:flex-col')}>
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Keluar' : undefined}
            aria-label={collapsed ? 'Keluar' : undefined}
            className="flex h-10 flex-1 items-center gap-3 rounded-lg px-3 text-sm font-medium text-sidebar-muted transition-colors hover:bg-sidebar-hover hover:text-sidebar-foreground md:justify-start"
          >
            <LogOut className="size-[18px] shrink-0" aria-hidden="true" />
            <span className={cn(hideWhenCollapsed)}>Keluar</span>
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
            title={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
            className="hidden size-10 shrink-0 items-center justify-center rounded-lg text-sidebar-muted transition-colors hover:bg-sidebar-hover hover:text-sidebar-foreground md:inline-flex"
          >
            {collapsed ? (
              <ChevronsRight className="size-[18px]" aria-hidden="true" />
            ) : (
              <ChevronsLeft className="size-[18px]" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </aside>
  )
}

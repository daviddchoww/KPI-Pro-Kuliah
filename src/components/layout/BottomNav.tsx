import { Menu } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { bottomNavFor } from '@/components/layout/nav'
import { usePermissions } from '@/data/authStore'
import { cn } from '@/lib/cn'

interface BottomNavProps {
  onOpenMenu: () => void
}

/** Navigasi bawah khusus mobile: maks. 4 tautan + tombol Menu (drawer). */
export function BottomNav({ onOpenMenu }: BottomNavProps) {
  const items = bottomNavFor(usePermissions())
  const itemClass =
    'flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors'

  return (
    <nav
      aria-label="Navigasi cepat"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch gap-1 px-2 py-1">
        {items.map((item) => (
          <li key={item.to} className="flex flex-1">
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                cn(itemClass, isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground')
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-200',
                      isActive && 'bg-primary/12',
                    )}
                  >
                    <item.icon className="size-5" aria-hidden="true" />
                  </span>
                  {item.short}
                </>
              )}
            </NavLink>
          </li>
        ))}
        <li className="flex flex-1">
          <button
            type="button"
            onClick={onOpenMenu}
            className={cn(itemClass, 'text-muted-foreground hover:text-foreground')}
          >
            <span className="flex h-7 w-12 items-center justify-center">
              <Menu className="size-5" aria-hidden="true" />
            </span>
            Menu
          </button>
        </li>
      </ul>
    </nav>
  )
}

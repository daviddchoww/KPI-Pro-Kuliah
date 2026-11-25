import { Menu } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { Avatar } from '@/components/common/Avatar'
import { BrandLogo } from '@/components/common/BrandLogo'
import { pageTitleFor } from '@/components/layout/nav'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { APP_NAME } from '@/constants/brand'
import { useCurrentEmployee } from '@/data/authStore'
import { useAvatarUrl } from '@/lib/profile'

interface TopbarProps {
  menuOpen: boolean
  onOpenMenu: () => void
}

export function Topbar({ menuOpen, onOpenMenu }: TopbarProps) {
  const { pathname } = useLocation()
  const currentEmployee = useCurrentEmployee()
  const photoUrl = useAvatarUrl(currentEmployee?.fotoPath)
  const title = pageTitleFor(pathname)

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/65">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Buka menu"
          aria-expanded={menuOpen}
          className="-ml-2 inline-flex size-10 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-muted md:hidden"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>

        <Link to="/" className="flex items-center gap-2 md:hidden" aria-label={`${APP_NAME} — beranda`}>
          <BrandLogo title="" className="size-8" />
        </Link>

        <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
          <ol className="flex items-center gap-2 text-sm">
            <li className="hidden text-muted-foreground md:block">{APP_NAME}</li>
            <li aria-hidden="true" className="hidden text-border md:block">/</li>
            <li className="truncate font-semibold text-foreground" aria-current="page">
              {title}
            </li>
          </ol>
        </nav>

        <div className="flex items-center gap-1">
          <ThemeToggle />
          {currentEmployee && (
            <Link
              to="/profil"
              aria-label={`Profil ${currentEmployee.nama}`}
              className="ml-1 rounded-full ring-offset-2 ring-offset-background transition-shadow hover:ring-2 hover:ring-primary/40"
            >
              <Avatar name={currentEmployee.nama} src={photoUrl} size="sm" />
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}

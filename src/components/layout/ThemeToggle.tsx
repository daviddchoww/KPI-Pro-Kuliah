import { Monitor, Moon, Sun } from 'lucide-react'
import { cn } from '@/lib/cn'
import { nextTheme, useTheme, type Theme } from '@/lib/theme'

const META: Record<Theme, { icon: typeof Sun; label: string }> = {
  light: { icon: Sun, label: 'Terang' },
  dark: { icon: Moon, label: 'Gelap' },
  system: { icon: Monitor, label: 'Ikuti sistem' },
}

/** Tombol siklus tema: Terang → Gelap → Ikuti sistem. */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme()
  const { icon: Icon, label } = META[theme]
  const next = META[nextTheme(theme)].label

  return (
    <button
      type="button"
      onClick={() => setTheme(nextTheme(theme))}
      aria-label={`Tema: ${label}. Ganti ke ${next}`}
      title={`Tema: ${label}`}
      className={cn(
        'inline-flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors',
        'hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35',
        className,
      )}
    >
      <Icon key={theme} className="size-5 animate-fade-in" aria-hidden="true" />
    </button>
  )
}

import { cn } from '@/lib/cn'

interface BrandLogoProps {
  /**
   * `default` untuk latar terang. `onDark` untuk latar gelap (sidebar, layar
   * loading): warna biru tua di logo dicerahkan supaya tulisan "ISTA" tetap
   * terbaca. Keduanya PNG transparan hasil olahan dari logo asli.
   */
  variant?: 'default' | 'onDark'
  className?: string
}

export function BrandLogo({ variant = 'default', className }: BrandLogoProps) {
  return (
    <img
      src={variant === 'onDark' ? '/logo-vista-light.png' : '/logo-vista.png'}
      alt="Logo Vista"
      className={cn('shrink-0 object-contain', className)}
    />
  )
}

import { cn } from '@/lib/cn'

interface BrandLogoProps {
  /**
   * `default` mengikuti tema: logo asli di mode terang, versi dicerahkan di
   * mode gelap. `onDark` untuk latar yang selalu gelap (sidebar, layar
   * loading): warna biru tua di logo dicerahkan supaya tulisan "ISTA" tetap
   * terbaca. Keduanya PNG transparan hasil olahan dari logo asli.
   */
  variant?: 'default' | 'onDark'
  className?: string
}

export function BrandLogo({ variant = 'default', className }: BrandLogoProps) {
  const base = cn('shrink-0 object-contain', className)
  if (variant === 'onDark') {
    return <img src="/logo-vista-light.png" alt="Logo Vista" className={base} />
  }
  return (
    <>
      <img src="/logo-vista.png" alt="Logo Vista" className={cn(base, 'dark:hidden')} />
      <img src="/logo-vista-light.png" alt="" aria-hidden="true" className={cn(base, 'hidden dark:block')} />
    </>
  )
}

import { useId } from 'react'
import { cn } from '@/lib/cn'

interface BrandLogoProps {
  /**
   * Dipertahankan untuk kompatibilitas pemanggil lama. Logo KPI Promax berupa
   * tile bergradien sendiri, jadi tampil sama di latar terang maupun gelap.
   */
  variant?: 'default' | 'onDark'
  className?: string
  /** Teks alternatif; kosongkan bila nama aplikasi sudah tertulis di sebelahnya. */
  title?: string
}

/**
 * Logo KPI Promax: tile teal→biru laut, huruf "P" yang batangnya seperti bar
 * KPI, dan titik amber sebagai data point / puncak performa ("P.").
 * Versi file statis: public/logo-promax.svg (favicon).
 */
export function BrandLogo({ className, title = 'KPI Promax' }: BrandLogoProps) {
  const id = useId().replace(/:/g, '')
  const bg = `pmx-bg-${id}`
  const shine = `pmx-shine-${id}`
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      role={title ? 'img' : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
      className={cn('shrink-0', className)}
    >
      <defs>
        <linearGradient id={bg} x1="6" y1="4" x2="60" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2DD4BF" />
          <stop offset="0.55" stopColor="#0F766E" />
          <stop offset="1" stopColor="#0B3B5C" />
        </linearGradient>
        <linearGradient id={shine} x1="32" y1="0" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${bg})`} />
      <rect width="64" height="64" rx="16" fill={`url(#${shine})`} />
      <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="15.25" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="1.5" />
      <path
        d="M22.5 46V18.5H35a10.5 10.5 0 0 1 0 21H29"
        stroke="#FFFFFF"
        strokeWidth="8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="45.5" cy="46" r="5" fill="#FBBF24" />
      <circle cx="45.5" cy="46" r="5" stroke="#0B3B5C" strokeOpacity="0.25" strokeWidth="1" />
    </svg>
  )
}

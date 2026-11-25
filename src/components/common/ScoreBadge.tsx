import { Gauge } from 'lucide-react'
import { badgeClass } from '@/components/ui/badge'
import type { Rating } from '@/data/types'
import { cn } from '@/lib/cn'
import { formatScore } from '@/lib/format'
import { getRating } from '@/lib/scoring'

const RATING_STYLES: Record<Rating, string> = {
  'Top Performer': 'bg-rating-top/10 text-rating-top ring-rating-top/25',
  Average: 'bg-rating-average/10 text-rating-average ring-rating-average/25',
  'Need Improvement': 'bg-rating-need/10 text-rating-need ring-rating-need/25',
}

interface ScoreBadgeProps {
  /** Nilai 0-100; null/undefined = belum dinilai. */
  value: number | null | undefined
  /** Teks di depan angka, mis. "Nilai". */
  label?: string
  /** Teks saat belum ada nilai; kosongkan untuk tidak menampilkan apa pun. */
  emptyLabel?: string
  className?: string
}

/**
 * Badge nilai (laporan harian, tahapan, project). Warna mengikuti kategori
 * KPI (90+ / 70-89 / <70), tetapi angka & label selalu tertulis.
 */
export function ScoreBadge({ value, label = 'Nilai', emptyLabel = 'Belum dinilai', className }: ScoreBadgeProps) {
  if (typeof value !== 'number') {
    if (!emptyLabel) return null
    return (
      <span className={cn(badgeClass, 'bg-muted text-muted-foreground ring-border', className)}>
        <Gauge className="size-3.5" aria-hidden="true" />
        {emptyLabel}
      </span>
    )
  }
  const rating = getRating(value)
  return (
    <span className={cn(badgeClass, 'tabular', RATING_STYLES[rating], className)} title={rating}>
      <Gauge className="size-3.5" aria-hidden="true" />
      {label} {formatScore(value)}
    </span>
  )
}

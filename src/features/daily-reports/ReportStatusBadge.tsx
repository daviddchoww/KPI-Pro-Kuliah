import { CheckCircle2, Clock, XCircle } from 'lucide-react'
import { addDays } from '@/data/repositories/dailyReports'
import { cn } from '@/lib/cn'
import type { DailyReportStatus } from '@/data/types'

const STYLES: Record<DailyReportStatus, { className: string; icon: typeof Clock; label: string }> = {
  Menunggu: { className: 'bg-warning/10 text-warning', icon: Clock, label: 'Menunggu konfirmasi' },
  Dikonfirmasi: { className: 'bg-status-ongoing/10 text-status-ongoing', icon: CheckCircle2, label: 'Dikonfirmasi' },
  Ditolak: { className: 'bg-destructive/10 text-destructive', icon: XCircle, label: 'Ditolak' },
}

export function ReportStatusBadge({ status, className }: { status: DailyReportStatus; className?: string }) {
  const style = STYLES[status]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
        style.className,
        className,
      )}
    >
      <style.icon className="size-3.5" />
      {style.label}
    </span>
  )
}

export function BonusBadge({ value, className }: { value: number; className?: string }) {
  if (value <= 0) return null
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary',
        className,
      )}
      title="Bonus point dari penanggung jawab"
    >
      +{value} bonus
    </span>
  )
}

export const INPUT_CLASS =
  'mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:bg-muted disabled:text-muted-foreground'

export const PRIMARY_BUTTON =
  'inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60'

export const SECONDARY_BUTTON =
  'inline-flex items-center justify-center gap-1.5 rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-60'

export type RangeKey = 'today' | '7' | '30'

export const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: 'today', label: 'Hari ini' },
  { key: '7', label: '7 hari' },
  { key: '30', label: '30 hari' },
]

export function RangeTabs({ value, onChange }: { value: RangeKey; onChange: (v: RangeKey) => void }) {
  return (
    <div className="inline-flex rounded-lg border border-border p-0.5" role="tablist">
      {RANGE_OPTIONS.map((opt) => (
        <button
          key={opt.key}
          type="button"
          role="tab"
          aria-selected={value === opt.key}
          onClick={() => onChange(opt.key)}
          className={cn(
            'rounded-md px-3 py-1 text-xs font-medium',
            value === opt.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

/** Tanggal awal rentang (inklusif) untuk tab Hari ini / 7 hari / 30 hari. */
export function rangeFrom(range: RangeKey, today: string): string {
  if (range === 'today') return today
  return addDays(today, -(Number(range) - 1))
}

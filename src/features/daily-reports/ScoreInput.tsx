import { inlineInputClass } from '@/components/ui/field'
import { cn } from '@/lib/cn'
import { getRating } from '@/lib/scoring'

const QUICK = [60, 70, 80, 90, 100]

interface ScoreInputProps {
  value: number | null
  onChange: (value: number | null) => void
  /** Konfirmasi beberapa laporan sekaligus: nilai yang sama untuk semuanya. */
  multiple?: boolean
}

/** Input nilai laporan harian 0-100 (wajib saat konfirmasi, migrations/0019). */
export function ScoreInput({ value, onChange, multiple = false }: ScoreInputProps) {
  const missing = value === null
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="nilai-laporan" className="text-sm font-medium text-foreground">
          Nilai laporan <span className="text-destructive">*</span>
        </label>
        <div className="flex items-center gap-2">
          {!missing && (
            <span className="text-xs font-semibold text-muted-foreground">{getRating(value)}</span>
          )}
          <input
            id="nilai-laporan"
            type="number"
            inputMode="numeric"
            min={0}
            max={100}
            placeholder="0–100"
            value={value ?? ''}
            onChange={(e) => {
              const raw = e.target.value
              onChange(raw === '' ? null : Math.min(100, Math.max(0, Math.round(Number(raw) || 0))))
            }}
            aria-invalid={missing}
            aria-describedby="nilai-laporan-hint"
            className={cn(inlineInputClass, 'h-10 w-20 px-2 text-right text-base font-bold')}
          />
        </div>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={value ?? 0}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label="Nilai laporan (geser)"
        className={cn('mt-2 w-full accent-primary', missing && 'opacity-50')}
      />
      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Pilih nilai cepat">
        {QUICK.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-pressed={value === n}
            className={cn(
              'h-8 min-w-11 rounded-full border px-3 text-xs font-semibold transition-colors',
              value === n
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border text-foreground hover:bg-muted',
            )}
          >
            {n}
          </button>
        ))}
      </div>
      <p id="nilai-laporan-hint" className={cn('mt-1.5 text-xs', missing ? 'text-destructive' : 'text-muted-foreground')}>
        {missing
          ? 'Wajib diisi sebelum mengonfirmasi.'
          : multiple
            ? 'Nilai yang sama diberikan ke semua laporan terpilih (bisa diubah satu per satu).'
            : '90+ Top Performer · 70–89 Average · <70 Need Improvement'}
      </p>
    </div>
  )
}

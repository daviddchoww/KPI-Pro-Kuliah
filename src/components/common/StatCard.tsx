import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { ProgressBar } from '@/components/common/ProgressBar';
import { cardClass } from '@/components/ui/card';
import { cn } from '@/lib/cn';

export type StatTone = 'primary' | 'accent' | 'success' | 'info' | 'violet' | 'danger';

const TONES: Record<StatTone, { icon: string; glow: string }> = {
  primary: { icon: 'bg-primary/12 text-primary ring-primary/20', glow: 'from-primary/10' },
  accent: { icon: 'bg-accent/12 text-accent ring-accent/20', glow: 'from-accent/10' },
  success: { icon: 'bg-success/12 text-success ring-success/20', glow: 'from-success/10' },
  info: { icon: 'bg-info/12 text-info ring-info/20', glow: 'from-info/10' },
  violet: { icon: 'bg-status-review/12 text-status-review ring-status-review/20', glow: 'from-status-review/10' },
  danger: { icon: 'bg-destructive/12 text-destructive ring-destructive/20', glow: 'from-destructive/10' },
};

interface StatCardProps {
  label: string;
  value: ReactNode;
  subtitle?: ReactNode;
  icon: LucideIcon;
  tone?: StatTone;
  /** Override warna ikon (kompatibel dengan V0.1); utamakan `tone`. */
  iconClassName?: string;
  /** Bila diisi (0-100), progress bar dirender di dalam kartu. */
  progress?: number;
  className?: string;
}

export function StatCard({
  label,
  value,
  subtitle,
  icon: Icon,
  tone = 'primary',
  iconClassName,
  progress,
  className,
}: StatCardProps) {
  const toneStyle = TONES[tone];
  return (
    <div
      className={cn(
        cardClass,
        'group relative overflow-hidden p-5 transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-raised',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-gradient-to-br to-transparent opacity-80 blur-2xl',
          toneStyle.glow,
        )}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-muted-foreground">{label}</p>
          <p className="tabular mt-2 text-3xl font-extrabold tracking-tight text-foreground">{value}</p>
          {subtitle && <p className="mt-1 text-xs font-medium text-muted-foreground">{subtitle}</p>}
        </div>
        <div
          className={cn(
            'flex size-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset',
            toneStyle.icon,
            iconClassName,
          )}
        >
          <Icon className="size-5" aria-hidden="true" />
        </div>
      </div>
      {progress !== undefined && <ProgressBar value={progress} className="relative mt-4" />}
    </div>
  );
}

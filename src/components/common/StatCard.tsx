import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { ProgressBar } from '@/components/common/ProgressBar';
import { cn } from '@/lib/cn';

interface StatCardProps {
  label: string;
  value: ReactNode;
  subtitle?: string;
  icon: LucideIcon;
  iconClassName?: string;
  /** Bila diisi (0-100), progress bar dirender di dalam kartu. */
  progress?: number;
}

export function StatCard({
  label,
  value,
  subtitle,
  icon: Icon,
  iconClassName,
  progress,
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold text-foreground">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        <div
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary',
            iconClassName,
          )}
        >
          <Icon className="size-5" />
        </div>
      </div>
      {progress !== undefined && <ProgressBar value={progress} className="mt-4" />}
    </div>
  );
}

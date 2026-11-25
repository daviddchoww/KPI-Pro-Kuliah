import { cn } from '@/lib/cn';

interface ProgressBarProps {
  value: number;
  className?: string;
  barClassName?: string;
  /** Nama untuk pembaca layar; default "Progress". */
  label?: string;
}

export function ProgressBar({ value, className, barClassName, label = 'Progress' }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-muted', className)}
    >
      <div
        className={cn(
          'h-full rounded-full bg-gradient-to-r from-primary/70 to-primary transition-[width] duration-500 ease-out',
          barClassName,
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

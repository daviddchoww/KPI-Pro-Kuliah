import type { ChangeEvent } from 'react';
import { cn } from '@/lib/cn';

interface ScoreSliderProps {
  value: number;
  onChange: (value: number) => void;
  label?: string;
  className?: string;
}

export function ScoreSlider({ value, onChange, label, className }: ScoreSliderProps) {
  function handleSliderChange(event: ChangeEvent<HTMLInputElement>) {
    onChange(Number(event.target.value));
  }

  function handleNumberChange(event: ChangeEvent<HTMLInputElement>) {
    const next = Number(event.target.value);
    if (Number.isNaN(next)) return;
    onChange(Math.min(100, Math.max(0, next)));
  }

  return (
    <div className={cn('flex items-center gap-3', className)}>
      {label && <span className="text-sm text-muted-foreground">{label}</span>}
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={handleSliderChange}
        className="h-2 flex-1 cursor-pointer appearance-none rounded-full bg-muted accent-primary"
        aria-label={label}
      />
      <input
        type="number"
        min={0}
        max={100}
        value={value}
        onChange={handleNumberChange}
        className="w-16 rounded-md border border-border bg-surface px-2 py-1 text-right text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        aria-label={label ? `${label} (angka)` : undefined}
      />
    </div>
  );
}

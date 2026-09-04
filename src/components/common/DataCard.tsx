import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface DataCardProps {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function DataCard({ title, action, children, className }: DataCardProps) {
  return (
    <div className={cn('rounded-xl border border-border bg-surface p-5', className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h3 className="text-base font-semibold text-foreground">{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

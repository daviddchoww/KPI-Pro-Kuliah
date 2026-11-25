import type { ReactNode } from 'react';
import { cardClass } from '@/components/ui/card';
import { cn } from '@/lib/cn';

interface DataCardProps {
  title?: string;
  /** Teks kecil di bawah judul. */
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function DataCard({ title, description, action, children, className }: DataCardProps) {
  return (
    <section className={cn(cardClass, 'p-5 sm:p-6', className)}>
      {(title || action) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="text-base font-bold tracking-tight text-foreground">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

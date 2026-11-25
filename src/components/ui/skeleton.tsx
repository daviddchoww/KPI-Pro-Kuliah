import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

/** Placeholder saat memuat; ukuran diatur lewat className agar layout tidak bergeser. */
export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden="true" className={cn('skeleton rounded-lg', className)} {...props} />
}

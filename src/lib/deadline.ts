import { differenceInCalendarDays, parseISO } from 'date-fns'
import type { ProjectStatus } from '@/data/types'

/** Deadline dianggap "dekat" bila tersisa sebanyak ini hari atau kurang. */
export const DEADLINE_SOON_DAYS = 7

/**
 * - `overdue` : lewat deadline & belum Completed (ditandai badge "Terlambat").
 * - `soon`    : deadline dalam DEADLINE_SOON_DAYS hari ke depan.
 * - `normal`  : masih jauh. `done`: project Completed. `none`: tanpa deadline.
 */
export type DeadlineState = 'none' | 'done' | 'overdue' | 'soon' | 'normal'

export function getDeadlineState(
  deadline: string | null,
  status: ProjectStatus,
  today: Date = new Date(),
): DeadlineState {
  if (!deadline) return 'none'
  if (status === 'Completed') return 'done'
  const daysLeft = differenceInCalendarDays(parseISO(deadline), today)
  if (daysLeft < 0) return 'overdue'
  if (daysLeft <= DEADLINE_SOON_DAYS) return 'soon'
  return 'normal'
}

/** Warna teks deadline: merah hanya bila lewat, kuning bila dekat. */
export const DEADLINE_TEXT_CLASS: Record<DeadlineState, string> = {
  none: 'text-muted-foreground',
  done: 'text-muted-foreground',
  normal: 'text-muted-foreground',
  soon: 'font-medium text-amber-600',
  overdue: 'font-medium text-deadline',
}

import { describe, expect, it } from 'vitest'
import { getDeadlineState } from '@/lib/deadline'

const TODAY = new Date(2026, 9, 23) // 23 Okt 2026

describe('getDeadlineState', () => {
  it('lewat deadline & belum selesai -> overdue', () => {
    expect(getDeadlineState('2026-10-22', 'Ongoing', TODAY)).toBe('overdue')
  })
  it('lewat deadline tapi Completed -> done', () => {
    expect(getDeadlineState('2026-10-01', 'Completed', TODAY)).toBe('done')
  })
  it('deadline hari ini atau ≤ 7 hari -> soon', () => {
    expect(getDeadlineState('2026-10-23', 'Ongoing', TODAY)).toBe('soon')
    expect(getDeadlineState('2026-10-30', 'Planning', TODAY)).toBe('soon')
  })
  it('lebih dari 7 hari -> normal', () => {
    expect(getDeadlineState('2026-10-31', 'Ongoing', TODAY)).toBe('normal')
  })
  it('tanpa deadline -> none', () => {
    expect(getDeadlineState(null, 'Ongoing', TODAY)).toBe('none')
  })
})

import { describe, expect, it, vi } from 'vitest'
import { addDays, todayWib } from '@/data/repositories/dailyReports'
import { rangeFrom } from '@/features/daily-reports/ReportStatusBadge'

vi.mock('@/lib/supabaseClient', () => ({ supabase: {} }))

describe('laporan harian - tanggal', () => {
  it('todayWib memakai zona Asia/Jakarta', () => {
    vi.useFakeTimers()
    // 30 Okt 2026 18:30 UTC = 31 Okt 01:30 WIB
    vi.setSystemTime(new Date('2026-10-30T18:30:00Z'))
    expect(todayWib()).toBe('2026-10-31')
    vi.useRealTimers()
  })

  it('addDays melewati batas bulan', () => {
    expect(addDays('2026-10-30', 3)).toBe('2026-11-02')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('rangeFrom inklusif', () => {
    expect(rangeFrom('today', '2026-10-30')).toBe('2026-10-30')
    expect(rangeFrom('7', '2026-10-30')).toBe('2026-10-24')
    expect(rangeFrom('30', '2026-10-30')).toBe('2026-10-01')
  })
})

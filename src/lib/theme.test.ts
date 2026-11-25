import { afterEach, describe, expect, it, vi } from 'vitest'
import { THEME_KEY, applyTheme, getStoredTheme, nextTheme, resolveTheme, setStoredTheme } from './theme'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  document.documentElement.className = ''
})

describe('theme', () => {
  it('default system bila belum disimpan', () => {
    expect(getStoredTheme()).toBe('system')
  })

  it('menyimpan & membaca pilihan', () => {
    setStoredTheme('dark')
    expect(localStorage.getItem(THEME_KEY)).toBe('dark')
    expect(getStoredTheme()).toBe('dark')
  })

  it('nilai tak dikenal dianggap system', () => {
    localStorage.setItem(THEME_KEY, 'ungu')
    expect(getStoredTheme()).toBe('system')
  })

  it('storage diblokir: baca → system, tulis tidak melempar', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(getStoredTheme()).toBe('system')
    expect(() => setStoredTheme('dark')).not.toThrow()
  })

  it('resolve system mengikuti preferensi OS', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })

  it('applyTheme memasang/melepas class dark', () => {
    applyTheme('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    applyTheme('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('siklus tema: light → dark → system → light', () => {
    expect(nextTheme('light')).toBe('dark')
    expect(nextTheme('dark')).toBe('system')
    expect(nextTheme('system')).toBe('light')
  })
})

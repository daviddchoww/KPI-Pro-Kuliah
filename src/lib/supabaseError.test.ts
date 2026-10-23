import { describe, expect, it } from 'vitest'
import { toErrorMessage } from '@/lib/supabaseError'

describe('toErrorMessage', () => {
  it('menerjemahkan login gagal', () => {
    expect(toErrorMessage(new Error('Invalid login credentials'))).toBe('Email atau password salah.')
  })

  it('menerjemahkan aturan kekuatan password sesuai daftar dari Supabase', () => {
    const msg =
      'Password should contain at least one character of each: abcdefghijklmnopqrstuvwxyz, ABCDEFGHIJKLMNOPQRSTUVWXYZ, 0123456789'
    expect(toErrorMessage(new Error(msg))).toBe('Password harus mengandung huruf kecil, huruf besar, angka.')
  })

  it('mengenali simbol pada aturan password', () => {
    const msg =
      'Password should contain at least one character of each: abcdefghijklmnopqrstuvwxyz, 0123456789, !@#$%^&*()_+-=[]{};\'\\:"|<>?/`~'
    expect(toErrorMessage(new Error(msg))).toBe('Password harus mengandung huruf kecil, angka, simbol (mis. !@#$).')
  })

  it('pesan trigger berbahasa Indonesia lolos apa adanya', () => {
    expect(toErrorMessage({ message: 'Hanya Admin yang boleh mengubah email karyawan', code: 'P0001' })).toBe(
      'Hanya Admin yang boleh mengubah email karyawan (P0001)',
    )
  })
})

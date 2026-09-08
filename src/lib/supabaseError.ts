/**
 * Supabase mengembalikan PostgrestError — sebuah object biasa, BUKAN instance
 * `Error`. Jadi `error instanceof Error ? error.message : String(error)` selalu
 * jatuh ke cabang kedua dan mencetak "[object Object]", menyembunyikan pesan
 * aslinya. Helper ini menarik pesan yang benar dari semua bentuk yang mungkin.
 */
export function toErrorMessage(error: unknown): string {
  if (error === null || error === undefined) return 'Kesalahan tidak diketahui'
  if (typeof error === 'string') return error
  if (error instanceof Error) return error.message

  if (typeof error === 'object') {
    const record = error as Record<string, unknown>
    const parts = [record.message, record.details, record.hint]
      .filter((part): part is string => typeof part === 'string' && part.length > 0)

    if (parts.length > 0) {
      const code = typeof record.code === 'string' ? ` (${record.code})` : ''
      return `${parts.join(' — ')}${code}`
    }
  }

  return String(error)
}

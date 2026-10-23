// Pesan bawaan Supabase (Auth & Postgres) yang sering muncul ke user,
// diterjemahkan ke Bahasa Indonesia. Dicocokkan sebagai potongan teks,
// tanpa beda huruf besar/kecil. Pesan dari trigger kita sudah berbahasa
// Indonesia, jadi lolos apa adanya.
const TRANSLATIONS: [RegExp, string][] = [
  [/invalid login credentials/i, 'Email atau password salah.'],
  [/email not confirmed/i, 'Email belum diverifikasi. Cek inbox Anda dan klik link verifikasinya dulu.'],
  [/user already registered/i, 'Email ini sudah terdaftar. Silakan masuk, atau gunakan email lain.'],
  [/password should be at least/i, 'Password terlalu pendek (minimal 8 karakter).'],
  [/(pwned|leaked|compromised|known to be weak)/i, 'Password ini pernah bocor di internet. Gunakan password lain.'],
  [/(rate limit|too many requests|security purposes)/i, 'Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.'],
  [/unable to validate email address/i, 'Format email tidak valid.'],
  [/signups? not allowed/i, 'Pendaftaran akun sedang ditutup.'],
  [/failed to fetch|network ?error/i, 'Tidak bisa terhubung ke server. Periksa koneksi internet Anda.'],
  [/jwt expired/i, 'Sesi login sudah habis. Silakan masuk lagi.'],
  [/kpi_assessments_employee_periode_key/i, 'Karyawan ini sudah punya penilaian untuk periode tersebut.'],
  [/projects_(tanggal_selesai|deadline)_check/i, 'Tanggal selesai dan deadline tidak boleh sebelum tanggal mulai.'],
  [/project_phases_done_progress_check/i, 'Tahapan berstatus Done harus ber-progress 100%.'],
  [/employees_telepon_check/i, 'Nomor telepon tidak valid (6-20 digit, boleh diawali +).'],
  [/new password should be different/i, 'Password baru harus berbeda dari password lama.'],
  [/(object exceeded|maximum allowed size|payload too large)/i, 'Ukuran foto maksimal 2 MB.'],
  [/mime type .* is not supported/i, 'Format foto harus JPG, PNG, atau WebP.'],
  [/(row-level security|permission denied)/i, 'Anda tidak punya izin untuk melakukan perubahan ini.'],
]

// "Password should contain at least one character of each: abc..., ABC..., 012..."
// — isi daftarnya mengikuti Password Requirements di dashboard Supabase.
function translatePasswordRequirements(message: string): string | null {
  const match = /should contain at least one character of each:\s*(.+)$/i.exec(message)
  if (!match) return null
  const parts = match[1].split(/,\s*/).map((set) => {
    if (/^[a-z]+$/.test(set)) return 'huruf kecil'
    if (/^[A-Z]+$/.test(set)) return 'huruf besar'
    if (/^[0-9]+$/.test(set)) return 'angka'
    return 'simbol (mis. !@#$)'
  })
  return `Password harus mengandung ${parts.join(', ')}.`
}

function translate(message: string): string {
  const requirement = translatePasswordRequirements(message)
  if (requirement) return requirement
  const hit = TRANSLATIONS.find(([pattern]) => pattern.test(message))
  return hit ? hit[1] : message
}

/**
 * Supabase mengembalikan PostgrestError — sebuah object biasa, BUKAN instance
 * `Error`. Jadi `error instanceof Error ? error.message : String(error)` selalu
 * jatuh ke cabang kedua dan mencetak "[object Object]", menyembunyikan pesan
 * aslinya. Helper ini menarik pesan yang benar dari semua bentuk yang mungkin,
 * lalu menerjemahkan pesan umum ke Bahasa Indonesia.
 */
export function toErrorMessage(error: unknown): string {
  if (error === null || error === undefined) return 'Kesalahan tidak diketahui'
  if (typeof error === 'string') return translate(error)
  if (error instanceof Error) return translate(error.message)

  if (typeof error === 'object') {
    const record = error as Record<string, unknown>
    const parts = [record.message, record.details, record.hint]
      .filter((part): part is string => typeof part === 'string' && part.length > 0)

    if (parts.length > 0) {
      const raw = parts.join(' — ')
      const translated = translate(raw)
      if (translated !== raw) return translated
      const code = typeof record.code === 'string' ? ` (${record.code})` : ''
      return `${raw}${code}`
    }
  }

  return String(error)
}

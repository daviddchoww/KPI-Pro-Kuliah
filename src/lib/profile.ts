import { useEffect, useState } from 'react'
import { useKpiStore } from '@/data/store'
import { supabase } from '@/lib/supabaseClient'
import { toErrorMessage } from '@/lib/supabaseError'

// Data yang boleh diubah sendiri oleh pemilik akun di halaman Profil:
// foto, nomor telepon, password. Nama/email/role/posisi/departemen tetap
// hanya lewat halaman Karyawan (Admin/HR-PM).
//
// Foto profil disimpan di bucket privat "avatars" dengan path
// <employee_id>/<nama file> (policy storage di migrations/0016: baca untuk
// pemilik + Admin/HR-PM, tulis hanya pemilik folder). Karena privat, foto
// ditampilkan lewat signed URL berumur pendek, di-cache per path.

const BUCKET = 'avatars'
const SIGNED_URL_TTL_SECONDS = 60 * 60
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024
export const PHOTO_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const urlCache = new Map<string, { url: string; expiresAt: number }>()

async function signedUrl(path: string): Promise<string | null> {
  const cached = urlCache.get(path)
  if (cached && cached.expiresAt > Date.now()) return cached.url
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, SIGNED_URL_TTL_SECONDS)
  if (error || !data) return null
  // Dianggap kedaluwarsa 5 menit lebih awal supaya gambar tidak putus di tengah jalan.
  urlCache.set(path, { url: data.signedUrl, expiresAt: Date.now() + (SIGNED_URL_TTL_SECONDS - 300) * 1000 })
  return data.signedUrl
}

/** Signed URL foto profil, atau null (belum ada foto / tidak berhak / gagal). */
export function useAvatarUrl(path: string | null | undefined): string | null {
  const [resolved, setResolved] = useState<{ path: string; url: string | null } | null>(null)

  useEffect(() => {
    if (!path) return
    let cancelled = false
    void signedUrl(path).then((url) => {
      if (!cancelled) setResolved({ path, url })
    })
    return () => {
      cancelled = true
    }
  }, [path])

  return path && resolved?.path === path ? resolved.url : null
}

export type ProfileResult = { ok: true } | { ok: false; message: string }

function setLocalPhoto(employeeId: string, fotoPath: string | null) {
  useKpiStore.setState((s) => ({
    employees: s.employees.map((e) => (e.id === employeeId ? { ...e, fotoPath } : e)),
  }))
}

export async function uploadMyPhoto(
  employeeId: string,
  oldPath: string | null | undefined,
  file: File,
): Promise<ProfileResult> {
  if (!PHOTO_MIME_TYPES.includes(file.type)) {
    return { ok: false, message: 'Format foto harus JPG, PNG, atau WebP.' }
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return { ok: false, message: 'Ukuran foto maksimal 2 MB.' }
  }

  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
  // Nama file unik per unggahan: signed URL lama tidak menampilkan foto basi.
  const path = `${employeeId}/${Date.now()}.${ext}`
  const upload = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type })
  if (upload.error) return { ok: false, message: toErrorMessage(upload.error) }

  const { error } = await supabase.rpc('set_my_photo', { p_path: path })
  if (error) {
    await supabase.storage.from(BUCKET).remove([path])
    return { ok: false, message: toErrorMessage(error) }
  }

  setLocalPhoto(employeeId, path)
  if (oldPath) void supabase.storage.from(BUCKET).remove([oldPath])
  return { ok: true }
}

export async function removeMyPhoto(employeeId: string, oldPath: string): Promise<ProfileResult> {
  const { error } = await supabase.rpc('set_my_photo', { p_path: null })
  if (error) return { ok: false, message: toErrorMessage(error) }
  setLocalPhoto(employeeId, null)
  void supabase.storage.from(BUCKET).remove([oldPath])
  return { ok: true }
}

export async function updateMyPhone(employeeId: string, telepon: string): Promise<ProfileResult> {
  const { error } = await supabase.rpc('update_my_phone', { p_telepon: telepon })
  if (error) return { ok: false, message: toErrorMessage(error) }
  useKpiStore.setState((s) => ({
    employees: s.employees.map((e) => (e.id === employeeId ? { ...e, telepon: telepon.trim() } : e)),
  }))
  return { ok: true }
}

/**
 * Password lama diverifikasi dulu dengan login ulang (akun yang sama, jadi
 * sesi tidak berpindah); baru setelah itu password baru disimpan.
 */
export async function changeMyPassword(
  email: string,
  oldPassword: string,
  newPassword: string,
): Promise<ProfileResult> {
  const reauth = await supabase.auth.signInWithPassword({ email, password: oldPassword })
  if (reauth.error) {
    const message = toErrorMessage(reauth.error)
    return {
      ok: false,
      message: message === 'Email atau password salah.' ? 'Password lama salah.' : message,
    }
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) return { ok: false, message: toErrorMessage(error) }
  return { ok: true }
}

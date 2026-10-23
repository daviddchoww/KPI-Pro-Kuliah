import { zodResolver } from '@hookform/resolvers/zod'
import { BrandLogo } from '@/components/common/BrandLogo'
import { APP_NAME } from '@/constants/brand'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate } from 'react-router-dom'
import { z } from 'zod'
import { useAuthStore } from '@/data/authStore'
import { signUp } from '@/lib/supabaseAuth'

const signUpSchema = z
  .object({
    nama: z.string().trim().min(1, 'Nama wajib diisi'),
    email: z.string().trim().min(1, 'Email wajib diisi').email('Format email tidak valid'),
    password: z.string().min(6, 'Password minimal 6 karakter'),
    konfirmasiPassword: z.string().min(1, 'Konfirmasi password wajib diisi'),
  })
  .refine((values) => values.password === values.konfirmasiPassword, {
    message: 'Konfirmasi password tidak cocok',
    path: ['konfirmasiPassword'],
  })

type SignUpFormValues = z.infer<typeof signUpSchema>

export function SignUpPage() {
  const session = useAuthStore((s) => s.session)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignUpFormValues>({ resolver: zodResolver(signUpSchema) })

  if (session) {
    return <Navigate to="/dashboard" replace />
  }

  async function onSubmit(values: SignUpFormValues) {
    setFormError(null)
    setSubmitting(true)
    const result = await signUp(values.nama, values.email, values.password)
    setSubmitting(false)
    if (!result.ok) {
      setFormError(result.message)
      return
    }
    setDone(true)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <BrandLogo className="size-12" />
          <span className="text-lg font-bold leading-tight text-foreground">{APP_NAME}</span>
        </div>

        {done ? (
          <>
            <h1 className="text-xl font-bold text-foreground">Akun berhasil dibuat</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Kalau project ini mewajibkan verifikasi email, cek inbox Anda dan klik link
              verifikasinya dulu. Akun baru perlu disetujui Admin sebelum bisa melihat data,
              kecuali email Anda sudah didaftarkan sebagai karyawan.
            </p>
            <Link
              to="/login"
              className="mt-4 inline-block w-full rounded-md bg-primary px-4 py-2 text-center text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Ke halaman Login
            </Link>
          </>
        ) : (
          <>
            <h1 className="text-xl font-bold text-foreground">Daftar Akun</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Pakai email yang sama dengan data karyawan Anda supaya role lama otomatis
              tertaut. Email yang belum terdaftar harus disetujui Admin dulu.
            </p>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              <div>
                <label htmlFor="signup-nama" className="text-sm font-medium text-foreground">
                  Nama Lengkap
                </label>
                <input
                  id="signup-nama"
                  {...register('nama')}
                  className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                {errors.nama && <p className="mt-1 text-xs text-destructive">{errors.nama.message}</p>}
              </div>

              <div>
                <label htmlFor="signup-email" className="text-sm font-medium text-foreground">
                  Email
                </label>
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  {...register('email')}
                  className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-destructive">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="signup-password" className="text-sm font-medium text-foreground">
                  Password
                </label>
                <input
                  id="signup-password"
                  type="password"
                  autoComplete="new-password"
                  {...register('password')}
                  className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-destructive">{errors.password.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="signup-konfirmasi" className="text-sm font-medium text-foreground">
                  Konfirmasi Password
                </label>
                <input
                  id="signup-konfirmasi"
                  type="password"
                  autoComplete="new-password"
                  {...register('konfirmasiPassword')}
                  className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                {errors.konfirmasiPassword && (
                  <p className="mt-1 text-xs text-destructive">{errors.konfirmasiPassword.message}</p>
                )}
              </div>

              {formError && <p className="text-sm text-destructive">{formError}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Memproses…' : 'Daftar'}
              </button>
            </form>

            <p className="mt-4 text-center text-sm text-muted-foreground">
              Sudah punya akun?{' '}
              <Link to="/login" className="font-medium text-primary hover:underline">
                Masuk
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  )
}

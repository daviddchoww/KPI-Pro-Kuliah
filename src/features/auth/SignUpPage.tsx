import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate } from 'react-router-dom'
import { z } from 'zod'
import { useAuthStore } from '@/data/authStore'
import { signUp } from '@/lib/supabaseAuth'
import { AlertCircle, MailCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { AuthShell } from '@/components/layout/AuthShell'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { fieldErrorClass, inputClass, labelClass } from '@/components/ui/field'
import { PasswordInput } from '@/components/ui/password-input'
import { cn } from '@/lib/cn'

const signUpSchema = z
  .object({
    nama: z.string().trim().min(1, 'Nama wajib diisi'),
    email: z.string().trim().min(1, 'Email wajib diisi').email('Format email tidak valid'),
    password: z.string().min(8, 'Password minimal 8 karakter'),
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
    <AuthShell>
      {done ? (
        <div className="text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-success/12 text-success ring-8 ring-success/5">
            <MailCheck className="size-7" aria-hidden="true" />
          </span>
          <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-foreground">Akun berhasil dibuat</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Cek inbox Anda dan klik link verifikasi email (kalau diminta). Setelah itu akun
            Anda menunggu persetujuan Admin sebelum bisa melihat data — hubungi Admin
            perusahaan supaya akun Anda ditautkan ke data karyawan yang benar.
          </p>
          <Link to="/login" className={cn(buttonVariants({ size: 'lg' }), 'mt-8 w-full')}>
            Ke halaman Login
          </Link>
        </div>
      ) : (
        <>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Daftar akun</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Pakai email kerja Anda. Setiap akun baru harus disetujui Admin dulu sebelum
            bisa melihat data.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4" noValidate>
            <Field id="signup-nama" label="Nama Lengkap" error={errors.nama?.message}>
              <input
                id="signup-nama"
                autoComplete="name"
                aria-invalid={Boolean(errors.nama)}
                {...register('nama')}
                className={inputClass}
              />
            </Field>

            <Field id="signup-email" label="Email" error={errors.email?.message}>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                placeholder="nama@perusahaan.com"
                aria-invalid={Boolean(errors.email)}
                {...register('email')}
                className={inputClass}
              />
            </Field>

            <Field
              id="signup-password"
              label="Password"
              error={errors.password?.message}
              hint="Minimal 8 karakter."
            >
              <PasswordInput
                id="signup-password"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.password)}
                {...register('password')}
              />
            </Field>

            <Field id="signup-konfirmasi" label="Konfirmasi Password" error={errors.konfirmasiPassword?.message}>
              <PasswordInput
                id="signup-konfirmasi"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.konfirmasiPassword)}
                {...register('konfirmasiPassword')}
              />
            </Field>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {formError}
              </div>
            )}

            <Button type="submit" size="lg" loading={submitting} className="mt-2 w-full">
              {submitting ? 'Memproses…' : 'Daftar'}
            </Button>
          </form>

          <p className="mt-8 text-center text-sm text-muted-foreground">
            Sudah punya akun?{' '}
            <Link to="/login" className="font-semibold text-primary underline-offset-4 hover:underline">
              Masuk
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  )
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string
  label: string
  error?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
      {error ? (
        <p className={fieldErrorClass} role="alert">
          <AlertCircle className="size-3.5" aria-hidden="true" />
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}

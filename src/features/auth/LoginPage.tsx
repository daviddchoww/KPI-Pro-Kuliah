import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { z } from 'zod'
import { AuthShell } from '@/components/layout/AuthShell'
import { Button } from '@/components/ui/button'
import { fieldErrorClass, inputClass, labelClass } from '@/components/ui/field'
import { PasswordInput } from '@/components/ui/password-input'
import { useAuthStore } from '@/data/authStore'
import { signIn } from '@/lib/supabaseAuth'

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email wajib diisi').email('Format email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
})

type LoginFormValues = z.infer<typeof loginSchema>

export function LoginPage() {
  const session = useAuthStore((s) => s.session)
  const location = useLocation()
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) })

  if (session) {
    const from = (location.state as { from?: string } | null)?.from ?? '/dashboard'
    return <Navigate to={from} replace />
  }

  async function onSubmit(values: LoginFormValues) {
    setFormError(null)
    setSubmitting(true)
    const result = await signIn(values.email, values.password)
    setSubmitting(false)
    if (!result.ok) setFormError(result.message)
  }

  return (
    <AuthShell>
      <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Selamat datang</h1>
      <p className="mt-2 text-sm text-muted-foreground">Masuk ke akun Anda untuk melanjutkan.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5" noValidate>
        <div>
          <label htmlFor="login-email" className={labelClass}>
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="nama@perusahaan.com"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
            {...register('email')}
            className={inputClass}
          />
          {errors.email && (
            <p id="login-email-error" className={fieldErrorClass}>
              <AlertCircle className="size-3.5" aria-hidden="true" />
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="login-password" className={labelClass}>
            Password
          </label>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'login-password-error' : undefined}
            {...register('password')}
          />
          {errors.password && (
            <p id="login-password-error" className={fieldErrorClass}>
              <AlertCircle className="size-3.5" aria-hidden="true" />
              {errors.password.message}
            </p>
          )}
        </div>

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {formError}
          </div>
        )}

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          {submitting ? 'Memproses…' : 'Masuk'}
          {!submitting && <ArrowRight aria-hidden="true" />}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Belum punya akun?{' '}
        <Link to="/signup" className="font-semibold text-primary underline-offset-4 hover:underline">
          Daftar sekarang
        </Link>
      </p>
    </AuthShell>
  )
}

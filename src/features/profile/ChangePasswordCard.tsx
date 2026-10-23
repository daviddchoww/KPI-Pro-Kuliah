import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { DataCard } from '@/components/common/DataCard'
import { changeMyPassword } from '@/lib/profile'

const passwordSchema = z
  .object({
    passwordLama: z.string().min(1, 'Password lama wajib diisi'),
    passwordBaru: z.string().min(8, 'Password baru minimal 8 karakter'),
    konfirmasiPassword: z.string().min(1, 'Konfirmasi password wajib diisi'),
  })
  .refine((values) => values.passwordBaru === values.konfirmasiPassword, {
    message: 'Konfirmasi password tidak cocok',
    path: ['konfirmasiPassword'],
  })
  .refine((values) => values.passwordBaru !== values.passwordLama, {
    message: 'Password baru harus berbeda dari password lama',
    path: ['passwordBaru'],
  })

type PasswordFormValues = z.infer<typeof passwordSchema>

const FIELDS: { name: keyof PasswordFormValues; label: string; autoComplete: string }[] = [
  { name: 'passwordLama', label: 'Password Lama', autoComplete: 'current-password' },
  { name: 'passwordBaru', label: 'Password Baru', autoComplete: 'new-password' },
  { name: 'konfirmasiPassword', label: 'Konfirmasi Password Baru', autoComplete: 'new-password' },
]

interface ChangePasswordCardProps {
  email: string
  className?: string
}

export function ChangePasswordCard({ email, className }: ChangePasswordCardProps) {
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PasswordFormValues>({ resolver: zodResolver(passwordSchema) })

  async function onSubmit(values: PasswordFormValues) {
    setMessage(null)
    setSubmitting(true)
    const result = await changeMyPassword(email, values.passwordLama, values.passwordBaru)
    setSubmitting(false)
    if (!result.ok) {
      setMessage({ ok: false, text: result.message })
      return
    }
    reset()
    setMessage({ ok: true, text: 'Password berhasil diganti. Gunakan password baru saat login berikutnya.' })
  }

  return (
    <DataCard title="Ganti Password" className={className}>
      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {FIELDS.map((field) => (
          <div key={field.name}>
            <label htmlFor={`pw-${field.name}`} className="text-sm font-medium text-foreground">
              {field.label}
            </label>
            <input
              id={`pw-${field.name}`}
              type="password"
              autoComplete={field.autoComplete}
              {...register(field.name)}
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {errors[field.name] && (
              <p className="mt-1 text-xs text-destructive">{errors[field.name]?.message}</p>
            )}
          </div>
        ))}
        <div className="flex flex-col gap-2 md:col-span-3 md:flex-row md:items-center">
          <button
            type="submit"
            disabled={submitting || !email}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Memproses…' : 'Ganti Password'}
          </button>
          {message && (
            <p className={`text-sm ${message.ok ? 'text-emerald-600' : 'text-destructive'}`}>
              {message.text}
            </p>
          )}
        </div>
      </form>
    </DataCard>
  )
}

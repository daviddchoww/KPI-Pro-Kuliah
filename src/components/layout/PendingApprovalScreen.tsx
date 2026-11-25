import { Clock, ShieldX } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { AuthShell } from '@/components/layout/AuthShell'
import { Button } from '@/components/ui/button'
import { signOut } from '@/lib/supabaseAuth'
import { cn } from '@/lib/cn'

interface PendingApprovalScreenProps {
  /** `pending`: menunggu disetujui. `unlisted`: tidak terdaftar / sudah ditolak. */
  reason: 'pending' | 'unlisted'
  email: string
  onRecheck: () => void
}

export function PendingApprovalScreen({ reason, email, onRecheck }: PendingApprovalScreenProps) {
  const navigate = useNavigate()
  const pending = reason === 'pending'
  const Icon = pending ? Clock : ShieldX

  async function handleLogout() {
    await signOut()
    navigate('/login')
  }

  return (
    <AuthShell>
      <span
        className={cn(
          'flex size-14 items-center justify-center rounded-full ring-8',
          pending ? 'bg-warning/12 text-warning ring-warning/5' : 'bg-destructive/10 text-destructive ring-destructive/5',
        )}
      >
        <Icon className="size-7" aria-hidden="true" />
      </span>
      <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-foreground">
        {pending ? 'Menunggu persetujuan Admin' : 'Akun belum terdaftar'}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        {pending
          ? 'Akun Anda sudah dibuat, tetapi belum bisa mengakses data sampai Admin menyetujuinya. Hubungi Admin perusahaan, lalu tekan "Cek lagi".'
          : 'Akun ini tidak terdaftar sebagai karyawan, atau pendaftarannya ditolak. Hubungi Admin perusahaan bila ini sebuah kesalahan.'}
      </p>
      {email && (
        <p className="mt-4 truncate rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm font-medium text-foreground">
          {email}
        </p>
      )}

      <div className="mt-8 flex gap-2">
        {pending && (
          <Button size="lg" onClick={onRecheck} className="flex-1">
            Cek lagi
          </Button>
        )}
        <Button size="lg" variant="outline" onClick={handleLogout} className="flex-1">
          Keluar
        </Button>
      </div>
    </AuthShell>
  )
}

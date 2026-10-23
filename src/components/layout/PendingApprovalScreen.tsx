import { Clock } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { BrandLogo } from '@/components/common/BrandLogo'
import { APP_NAME } from '@/constants/brand'
import { signOut } from '@/lib/supabaseAuth'

interface PendingApprovalScreenProps {
  /** `pending`: menunggu disetujui. `unlisted`: tidak terdaftar / sudah ditolak. */
  reason: 'pending' | 'unlisted'
  email: string
  onRecheck: () => void
}

export function PendingApprovalScreen({ reason, email, onRecheck }: PendingApprovalScreenProps) {
  const navigate = useNavigate()

  async function handleLogout() {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <BrandLogo className="size-12" />
          <span className="text-lg font-bold leading-tight text-foreground">{APP_NAME}</span>
        </div>

        <Clock className="size-10 text-muted-foreground" />
        <h1 className="mt-3 text-xl font-bold text-foreground">
          {reason === 'pending' ? 'Menunggu persetujuan Admin' : 'Akun belum terdaftar'}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {reason === 'pending'
            ? 'Akun Anda sudah dibuat, tetapi belum bisa mengakses data sampai Admin menyetujuinya. Hubungi Admin perusahaan, lalu tekan "Cek lagi".'
            : 'Akun ini tidak terdaftar sebagai karyawan, atau pendaftarannya ditolak. Hubungi Admin perusahaan bila ini sebuah kesalahan.'}
        </p>
        {email && <p className="mt-3 truncate text-sm font-medium text-foreground">{email}</p>}

        <div className="mt-6 flex gap-2">
          {reason === 'pending' && (
            <button
              type="button"
              onClick={onRecheck}
              className="flex-1 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Cek lagi
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex-1 rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
          >
            Keluar
          </button>
        </div>
      </div>
    </div>
  )
}

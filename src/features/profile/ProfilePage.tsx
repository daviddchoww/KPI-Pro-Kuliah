import { Camera, Info, Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Avatar } from '@/components/common/Avatar'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataCard } from '@/components/common/DataCard'
import { RoleBadge } from '@/components/common/RoleBadge'
import { PageHeader } from '@/components/layout/PageHeader'
import { useAuthStore, useCurrentEmployee, usePermissions } from '@/data/authStore'
import type { Employee } from '@/data/types'
import { ChangePasswordCard } from '@/features/profile/ChangePasswordCard'
import { MyKpiHistory } from '@/features/profile/MyKpiHistory'
import { formatDate } from '@/lib/format'
import {
  PHOTO_MIME_TYPES,
  removeMyPhoto,
  updateMyPhone,
  uploadMyPhoto,
  useAvatarUrl,
} from '@/lib/profile'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/cn'
import { inputClass } from '@/components/ui/field'

const ROLE_LABEL: Record<Employee['role'], string> = {
  admin: 'Admin',
  manager: 'HR / PM',
  supervisor: 'Supervisor',
  employee: 'Karyawan',
}

const INPUT_CLASS = inputClass

function PhotoCard({ employee }: { employee: Employee }) {
  const photoUrl = useAvatarUrl(employee.fotoPath)
  const fileInput = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false)

  async function handleFile(file: File | undefined) {
    if (!file) return
    setError(null)
    setBusy(true)
    const result = await uploadMyPhoto(employee.id, employee.fotoPath, file)
    setBusy(false)
    if (!result.ok) setError(result.message)
  }

  async function handleRemove() {
    if (!employee.fotoPath) return
    setError(null)
    setBusy(true)
    const result = await removeMyPhoto(employee.id, employee.fotoPath)
    setBusy(false)
    if (!result.ok) setError(result.message)
  }

  return (
    <DataCard className="overflow-hidden">
      <div
        aria-hidden="true"
        className="-mx-5 -mt-5 h-24 bg-sidebar bg-[radial-gradient(400px_160px_at_80%_0%,rgb(45_212_191_/_0.35),transparent_70%)] sm:-mx-6 sm:-mt-6"
      />
      <div className="-mt-12 flex flex-col items-center gap-3 text-center">
        <Avatar name={employee.nama} src={photoUrl} size="xl" className="ring-4 ring-card shadow-raised" />
        <div>
          <p className="text-lg font-semibold text-foreground">{employee.nama}</p>
          <RoleBadge role={employee.role} className="mt-1" />
        </div>
        <input
          ref={fileInput}
          type="file"
          accept={PHOTO_MIME_TYPES.join(',')}
          className="hidden"
          onChange={(e) => {
            void handleFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => fileInput.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Camera className="size-4" />
            {busy ? 'Memproses…' : employee.fotoPath ? 'Ganti Foto' : 'Unggah Foto'}
          </button>
          {employee.fotoPath && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmRemoveOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Trash2 className="size-4" />
              Hapus
            </button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">JPG, PNG, atau WebP · maks. 2 MB</p>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>

      <ConfirmDialog
        open={confirmRemoveOpen}
        onOpenChange={setConfirmRemoveOpen}
        title="Hapus foto profil?"
        description="Foto dihapus dan avatar kembali menampilkan inisial nama Anda."
        onConfirm={() => void handleRemove()}
      />
    </DataCard>
  )
}

function PhoneForm({ employee }: { employee: Employee }) {
  const [telepon, setTelepon] = useState(employee.telepon ?? '')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const unchanged = telepon.trim() === (employee.telepon ?? '')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const value = telepon.trim()
    if (value && !/^\+?[0-9][0-9 ()-]{5,19}$/.test(value)) {
      setMessage({ ok: false, text: 'Nomor telepon tidak valid (6-20 digit, boleh diawali +).' })
      return
    }
    setSaving(true)
    const result = await updateMyPhone(employee.id, value)
    setSaving(false)
    setMessage(result.ok ? { ok: true, text: 'Nomor telepon tersimpan.' } : { ok: false, text: result.message })
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 border-t border-border pt-4">
      <label htmlFor="profil-telepon" className="text-sm font-medium text-foreground">
        Nomor Telepon <span className="font-normal text-muted-foreground">(opsional)</span>
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="profil-telepon"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="mis. +62 812-3456-7890"
          value={telepon}
          onChange={(e) => {
            setTelepon(e.target.value)
            setMessage(null)
          }}
          className={INPUT_CLASS}
        />
        <button
          type="submit"
          disabled={saving || unchanged}
          className={cn(buttonVariants(), 'mt-1 shrink-0')}
        >
          {saving ? 'Menyimpan…' : 'Simpan'}
        </button>
      </div>
      {message && (
        <p className={`mt-1 text-xs ${message.ok ? 'text-success' : 'text-destructive'}`}>
          {message.text}
        </p>
      )}
    </form>
  )
}

export function ProfilePage() {
  const employee = useCurrentEmployee()
  const email = useAuthStore((s) => s.session?.user.email ?? '')
  const { isKaryawan } = usePermissions()

  if (!employee) {
    return (
      <>
        <PageHeader title="Profil Saya" />
        <p className="text-sm text-muted-foreground">Data karyawan untuk akun ini tidak ditemukan.</p>
      </>
    )
  }

  const details: [string, string][] = [
    ['Nama', employee.nama],
    ['Email', email || '-'],
    ['Posisi', employee.posisi || '-'],
    ['Departemen', employee.departemen || '-'],
    ['Tanggal Bergabung', formatDate(employee.tanggalBergabung)],
    ['Role', ROLE_LABEL[employee.role]],
  ]

  return (
    <>
      <PageHeader title="Profil Saya" subtitle="Data diri, foto, dan keamanan akun Anda" />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_2fr]">
        <PhotoCard employee={employee} />

        <DataCard title="Data Diri">
          <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            {details.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="truncate font-medium text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            Nama, email, posisi, departemen, dan role hanya bisa diubah oleh Admin atau HR.
          </p>
          {/* key: form di-reset kalau data telepon berubah dari luar (mis. diubah HR). */}
          <PhoneForm key={employee.telepon ?? ''} employee={employee} />
        </DataCard>
      </div>

      <ChangePasswordCard email={email} className="mt-4" />

      {isKaryawan && <MyKpiHistory employeeId={employee.id} className="mt-4" />}
    </>
  )
}

import { ArrowRightLeft, History, LogOut, Pencil, UserPlus } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Avatar } from '@/components/common/Avatar'
import { DataCard } from '@/components/common/DataCard'
import { EmptyState } from '@/components/common/EmptyState'
import { ProgressBar } from '@/components/common/ProgressBar'
import { RoleBadge } from '@/components/common/RoleBadge'
import { Dialog } from '@/components/ui/dialog'
import { usePermissions } from '@/data/authStore'
import {
  assignEmployee,
  releaseEmployee,
  useAssignmentsByProject,
} from '@/data/repositories/assignments'
import { useContributionsByProject, setContribution } from '@/data/repositories/contributions'
import { todayWib } from '@/data/repositories/dailyReports'
import { useEmployees } from '@/data/repositories/employees'
import { useProjects } from '@/data/repositories/projects'
import type { AlasanKeluar, Employee, Project, ProjectAssignment } from '@/data/types'
import { formatDate } from '@/lib/format'
import {
  INPUT_CLASS,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
} from '@/features/daily-reports/ReportStatusBadge'

interface TeamCardProps {
  project: Project
}

interface Member {
  employee: Employee
  persentase: number
  sejak: string | null
}

/** Berapa hari kalender (inklusif) sebuah penugasan berjalan, sampai hari ini bila masih aktif. */
function durasiHari(a: ProjectAssignment, today: string): number {
  const end = a.tanggalKeluar ?? today
  const ms = new Date(`${end}T00:00:00Z`).getTime() - new Date(`${a.tanggalMasuk}T00:00:00Z`).getTime()
  return Math.max(1, Math.round(ms / 86_400_000) + 1)
}

export function TeamCard({ project }: TeamCardProps) {
  const contributions = useContributionsByProject(project.id)
  const assignments = useAssignmentsByProject(project.id)
  const employees = useEmployees()
  const projects = useProjects()
  const { isEditor } = usePermissions()
  const today = todayWib()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftValue, setDraftValue] = useState(0)
  const [addOpen, setAddOpen] = useState(false)
  const [releasing, setReleasing] = useState<Employee | null>(null)
  const [showHistory, setShowHistory] = useState(false)

  const members: Member[] = project.memberIds
    .map((id) => {
      const employee = employees.find((e) => e.id === id)
      if (!employee) return null
      const persentase = contributions.find((c) => c.employeeId === id)?.persentase ?? 0
      const sejak =
        assignments.find((a) => a.employeeId === id && a.tanggalKeluar === null)?.tanggalMasuk ?? null
      return { employee, persentase, sejak }
    })
    .filter((m): m is Member => m !== null)
    .sort((a, b) => b.persentase - a.persentase)

  const history = assignments.filter((a) => a.tanggalKeluar !== null)

  function startEdit(employeeId: string, current: number) {
    setEditingId(employeeId)
    setDraftValue(current)
  }

  function saveEdit(employeeId: string) {
    // Database menolak nilai di luar 0-100 (check constraint), jadi dijepit di
    // sini supaya tampilan lokal & Supabase tidak berbeda.
    const persentase = Number.isFinite(draftValue) ? Math.min(100, Math.max(0, draftValue)) : 0
    setContribution(project.id, employeeId, persentase)
    setEditingId(null)
  }

  return (
    <DataCard
      title={`Tim & Penugasan (${members.length})`}
      action={
        isEditor && (
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted"
          >
            <UserPlus className="size-4" />
            Tambah
          </button>
        )
      }
    >
      {members.length === 0 ? (
        <EmptyState title="Belum ada anggota tim" description="Tambahkan karyawan beserta tanggal masuknya." className="py-10" />
      ) : (
        <div className="space-y-4">
          {members.map((m, index) => (
            <div key={m.employee.id} className="flex items-center gap-3">
              <span className="w-6 shrink-0 text-sm font-semibold text-muted-foreground">
                #{index + 1}
              </span>
              <Avatar name={m.employee.nama} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{m.employee.nama}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {m.employee.posisi || '-'}
                  {m.sejak && <> · sejak {formatDate(m.sejak)}</>}
                </p>
                {editingId !== m.employee.id && <ProgressBar value={m.persentase} className="mt-1.5" />}
              </div>
              {editingId === m.employee.id ? (
                <div className="flex shrink-0 items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={draftValue}
                    onChange={(e) => setDraftValue(Number(e.target.value))}
                    className="w-16 rounded-md border border-border bg-surface px-2 py-1 text-right text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => saveEdit(m.employee.id)}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Simpan
                  </button>
                </div>
              ) : (
                <div className="flex shrink-0 items-center gap-1">
                  <span className="mr-1 text-sm font-medium text-foreground">{m.persentase}%</span>
                  {isEditor && (
                    <>
                      <button
                        type="button"
                        onClick={() => startEdit(m.employee.id, m.persentase)}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                        aria-label={`Edit kontribusi ${m.employee.nama}`}
                        title="Edit kontribusi"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setReleasing(m.employee)}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                        aria-label={`Keluarkan atau pindahkan ${m.employee.nama}`}
                        title="Keluarkan / pindahkan"
                      >
                        <ArrowRightLeft className="size-4" />
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {history.length > 0 && (
        <div className="mt-4 border-t border-border pt-3">
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground"
          >
            <History className="size-3.5" />
            Riwayat keluar ({history.length}) {showHistory ? '▲' : '▼'}
          </button>
          {showHistory && (
            <ul className="mt-2 space-y-2">
              {history.map((a) => {
                const employee = employees.find((e) => e.id === a.employeeId)
                const tujuan = projects.find((p) => p.id === a.pindahKeProjectId)
                return (
                  <li key={a.id} className="flex items-start justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate text-foreground">{employee?.nama ?? 'Karyawan dihapus'}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(a.tanggalMasuk)} – {formatDate(a.tanggalKeluar)} · {a.alasanKeluar}
                        {tujuan && <> ke {tujuan.nama}</>}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-muted-foreground">
                      {durasiHari(a, today)} hari
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}

      {addOpen && (
        <AddMemberDialog project={project} employees={employees} onClose={() => setAddOpen(false)} />
      )}
      {releasing && (
        <ReleaseMemberDialog
          project={project}
          employee={releasing}
          sejak={members.find((m) => m.employee.id === releasing.id)?.sejak ?? null}
          projects={projects}
          onClose={() => setReleasing(null)}
        />
      )}
    </DataCard>
  )
}

function AddMemberDialog({
  project,
  employees,
  onClose,
}: {
  project: Project
  employees: Employee[]
  onClose: () => void
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [tanggal, setTanggal] = useState(todayWib())
  const [search, setSearch] = useState('')

  // Admin & HR/PM tidak menulis laporan harian, tapi tetap boleh dimasukkan
  // (mis. sebagai PIC); daftar diurutkan supaya karyawan lapangan di atas.
  const candidates = useMemo(() => {
    const q = search.trim().toLowerCase()
    return employees
      .filter((e) => !project.memberIds.includes(e.id))
      .filter((e) => !q || e.nama.toLowerCase().includes(q) || e.posisi.toLowerCase().includes(q))
      .sort((a, b) => Number(a.role !== 'employee') - Number(b.role !== 'employee') || a.nama.localeCompare(b.nama))
  }, [employees, project.memberIds, search])

  function toggle(id: string) {
    setSelected((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (selected.size === 0 || !tanggal) return
    for (const id of selected) assignEmployee(project.id, id, tanggal)
    onClose()
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title="Tambah anggota tim"
      description={`Karyawan yang ditambahkan bisa mengisi laporan harian di "${project.nama}" mulai tanggal masuk.`}
    >
      <form onSubmit={onSubmit} className="space-y-3">
        <div>
          <label htmlFor="assign-tanggal" className="text-sm font-medium text-foreground">
            Tanggal masuk
          </label>
          <input
            id="assign-tanggal"
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">Karyawan ({selected.size} dipilih)</p>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama / posisi"
            className={INPUT_CLASS}
          />
          <div className="mt-2 max-h-60 space-y-1 overflow-y-auto rounded-lg border border-border p-2">
            {candidates.length === 0 ? (
              <p className="p-2 text-sm text-muted-foreground">Semua karyawan sudah ada di tim.</p>
            ) : (
              candidates.map((e) => (
                <label key={e.id} className="flex items-center gap-2 rounded-md px-1.5 py-1 text-sm text-foreground hover:bg-muted">
                  <input
                    type="checkbox"
                    checked={selected.has(e.id)}
                    onChange={() => toggle(e.id)}
                    className="accent-primary"
                  />
                  <span className="min-w-0 flex-1 truncate">
                    {e.nama}
                    {e.posisi && <span className="text-muted-foreground"> · {e.posisi}</span>}
                  </span>
                  {e.role !== 'employee' && <RoleBadge role={e.role} />}
                </label>
              ))
            )}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className={SECONDARY_BUTTON}>
            Batal
          </button>
          <button type="submit" disabled={selected.size === 0 || !tanggal} className={PRIMARY_BUTTON}>
            <UserPlus className="size-4" />
            Tambahkan
          </button>
        </div>
      </form>
    </Dialog>
  )
}

const ALASAN_OPTIONS: { value: AlasanKeluar; label: string; hint: string }[] = [
  { value: 'Pindah project', label: 'Dipindahkan ke project lain', hint: 'Mis. pekerjaannya di sini sudah selesai dan dibutuhkan di project yang sedang berjalan.' },
  { value: 'Berhenti bekerja', label: 'Diberhentikan / berhenti bekerja', hint: 'Karyawan tidak lagi bekerja di project ini.' },
  { value: 'Project selesai', label: 'Bagiannya di project ini selesai', hint: 'Tugasnya di project ini tuntas, belum dipindah ke mana pun.' },
]

function ReleaseMemberDialog({
  project,
  employee,
  sejak,
  projects,
  onClose,
}: {
  project: Project
  employee: Employee
  sejak: string | null
  projects: Project[]
  onClose: () => void
}) {
  const [tanggalKeluar, setTanggalKeluar] = useState(todayWib())
  const [alasan, setAlasan] = useState<AlasanKeluar>('Pindah project')
  const [tujuanId, setTujuanId] = useState('')
  const [tanggalMasukBaru, setTanggalMasukBaru] = useState(todayWib())
  const [error, setError] = useState<string | null>(null)

  const tujuanOptions = projects.filter(
    (p) => p.id !== project.id && p.status !== 'Completed' && !p.memberIds.includes(employee.id),
  )

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (sejak && tanggalKeluar < sejak) {
      setError(`Tanggal keluar tidak boleh sebelum tanggal masuk (${formatDate(sejak)}).`)
      return
    }
    if (alasan === 'Pindah project' && !tujuanId) {
      setError('Pilih project tujuan.')
      return
    }
    releaseEmployee(project.id, employee.id, {
      tanggalKeluar,
      alasan,
      pindahKeProjectId: alasan === 'Pindah project' ? tujuanId : null,
      tanggalMasukBaru,
    })
    onClose()
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Keluarkan ${employee.nama}`}
      description={`Dari "${project.nama}"${sejak ? `, bergabung sejak ${formatDate(sejak)}` : ''}. Laporan hariannya tetap tersimpan.`}
    >
      <form onSubmit={onSubmit} className="space-y-3">
        <div>
          <label htmlFor="release-tanggal" className="text-sm font-medium text-foreground">
            Tanggal terakhir di project ini
          </label>
          <input
            id="release-tanggal"
            type="date"
            min={sejak ?? undefined}
            value={tanggalKeluar}
            onChange={(e) => {
              setTanggalKeluar(e.target.value)
              setError(null)
            }}
            className={INPUT_CLASS}
          />
          <p className="mt-1 text-xs text-muted-foreground">Masih bisa mengisi laporan harian sampai tanggal ini.</p>
        </div>

        <fieldset className="space-y-1.5">
          <legend className="text-sm font-medium text-foreground">Alasan</legend>
          {ALASAN_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className="flex cursor-pointer gap-2 rounded-lg border border-border p-2.5 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5"
            >
              <input
                type="radio"
                name="alasan"
                value={opt.value}
                checked={alasan === opt.value}
                onChange={() => {
                  setAlasan(opt.value)
                  setError(null)
                }}
                className="mt-0.5 accent-primary"
              />
              <span>
                <span className="font-medium text-foreground">{opt.label}</span>
                <span className="block text-xs text-muted-foreground">{opt.hint}</span>
              </span>
            </label>
          ))}
        </fieldset>

        {alasan === 'Pindah project' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="release-tujuan" className="text-sm font-medium text-foreground">
                Project tujuan
              </label>
              <select
                id="release-tujuan"
                value={tujuanId}
                onChange={(e) => {
                  setTujuanId(e.target.value)
                  setError(null)
                }}
                className={INPUT_CLASS}
              >
                <option value="">Pilih project</option>
                {tujuanOptions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama} ({p.status})
                  </option>
                ))}
              </select>
              {tujuanOptions.length === 0 && (
                <p className="mt-1 text-xs text-muted-foreground">Tidak ada project lain yang sedang berjalan.</p>
              )}
            </div>
            <div>
              <label htmlFor="release-masuk-baru" className="text-sm font-medium text-foreground">
                Mulai di project tujuan
              </label>
              <input
                id="release-masuk-baru"
                type="date"
                value={tanggalMasukBaru}
                onChange={(e) => setTanggalMasukBaru(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        )}

        {error && <p className="text-sm text-destructive">{error}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className={SECONDARY_BUTTON}>
            Batal
          </button>
          <button type="submit" className={PRIMARY_BUTTON}>
            {alasan === 'Pindah project' ? <ArrowRightLeft className="size-4" /> : <LogOut className="size-4" />}
            {alasan === 'Pindah project' ? 'Pindahkan' : 'Keluarkan'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

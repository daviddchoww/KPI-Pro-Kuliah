import { ClipboardList, Pencil, Send, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataCard } from '@/components/common/DataCard'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/layout/PageHeader'
import { ROLE_LABELS } from '@/constants/statuses'
import { useCurrentEmployee } from '@/data/authStore'
import {
  createReport,
  deleteReport,
  fetchMyReports,
  fetchReportFormContext,
  todayWib,
  updateReport,
  useAsyncData,
} from '@/data/repositories/dailyReports'
import type { DailyReport } from '@/data/types'
import { formatDate } from '@/lib/format'
import { ScoreBadge } from '@/components/common/ScoreBadge'
import {
  BonusBadge,
  INPUT_CLASS,
  TEXTAREA_CLASS,
  PRIMARY_BUTTON,
  RangeTabs,
  ReportStatusBadge,
  SECONDARY_BUTTON,
  rangeFrom,
  type RangeKey,
} from '@/features/daily-reports/ReportStatusBadge'

const LAST_PJ_KEY = 'kpi-vista:last-penanggung-jawab'

function readLastPj(): string {
  try {
    return localStorage.getItem(LAST_PJ_KEY) ?? ''
  } catch {
    return ''
  }
}

function saveLastPj(id: string): void {
  try {
    localStorage.setItem(LAST_PJ_KEY, id)
  } catch {
    // Penyimpanan browser tidak tersedia: cukup tidak diingat.
  }
}

interface FormState {
  projectId: string
  phaseId: string
  pekerjaan: string
  target: string
  penanggungJawabId: string
}

function emptyForm(): FormState {
  return { projectId: '', phaseId: '', pekerjaan: '', target: '', penanggungJawabId: readLastPj() }
}

export function MyDailyReportsPage() {
  const me = useCurrentEmployee()
  const today = todayWib()
  const [range, setRange] = useState<RangeKey>('7')
  const from = rangeFrom(range, today)

  const context = useAsyncData(() => fetchReportFormContext(), [])
  const reports = useAsyncData(() => fetchMyReports(from, today), [from, today])

  const [form, setForm] = useState<FormState>(emptyForm)
  const [editing, setEditing] = useState<DailyReport | null>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [toDelete, setToDelete] = useState<DailyReport | null>(null)

  const projects = context.data?.projects ?? []
  const reviewers = useMemo(
    () => (context.data?.reviewers ?? []).filter((r) => r.id !== me?.id),
    [context.data, me?.id],
  )
  const phases = (context.data?.phases ?? []).filter((p) => p.projectId === form.projectId)

  // Satu project aktif saja -> langsung terpilih. PJ terakhir yang sudah
  // tidak berhak lagi (mis. role-nya diubah) dikosongkan.
  useEffect(() => {
    if (!context.data) return
    setForm((f) => ({
      ...f,
      projectId: f.projectId || (context.data!.projects.length === 1 ? context.data!.projects[0].projectId : ''),
      penanggungJawabId: context.data!.reviewers.some((r) => r.id === f.penanggungJawabId && r.id !== me?.id)
        ? f.penanggungJawabId
        : '',
    }))
  }, [context.data, me?.id])

  const todays = (reports.data ?? []).filter((r) => r.tanggal === today)
  const pendingToday = todays.filter((r) => r.status === 'Menunggu').length
  const totalBonus = (reports.data ?? [])
    .filter((r) => r.status === 'Dikonfirmasi')
    .reduce((sum, r) => sum + r.bonusPoint, 0)

  const grouped = useMemo(() => {
    const map = new Map<string, DailyReport[]>()
    for (const r of reports.data ?? []) {
      map.set(r.tanggal, [...(map.get(r.tanggal) ?? []), r])
    }
    return [...map.entries()]
  }, [reports.data])

  function startEdit(report: DailyReport) {
    setEditing(report)
    setMessage(null)
    setForm({
      projectId: report.projectId,
      phaseId: report.phaseId ?? '',
      pekerjaan: report.pekerjaan,
      target: report.target,
      penanggungJawabId: report.penanggungJawabId ?? '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEdit() {
    setEditing(null)
    setForm((f) => ({ ...emptyForm(), projectId: f.projectId, penanggungJawabId: f.penanggungJawabId }))
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!me) return
    if (!form.projectId || !form.phaseId || !form.pekerjaan.trim() || !form.target.trim() || !form.penanggungJawabId) {
      setMessage({ kind: 'error', text: 'Lengkapi semua kolom laporan.' })
      return
    }
    setSaving(true)
    setMessage(null)
    const result = editing
      ? await updateReport(editing.id, form)
      : await createReport(me.id, form)
    setSaving(false)
    if (!result.ok) {
      setMessage({ kind: 'error', text: result.message })
      return
    }
    saveLastPj(form.penanggungJawabId)
    setMessage({
      kind: 'ok',
      text: editing
        ? 'Laporan diperbarui dan dikirim ulang ke penanggung jawab.'
        : 'Laporan terkirim. Menunggu konfirmasi penanggung jawab.',
    })
    setEditing(null)
    setForm((f) => ({ ...emptyForm(), projectId: f.projectId, penanggungJawabId: f.penanggungJawabId }))
    reports.reload()
  }

  async function confirmDelete() {
    if (!toDelete) return
    const result = await deleteReport(toDelete.id)
    setToDelete(null)
    if (!result.ok) setMessage({ kind: 'error', text: result.message })
    else {
      if (editing?.id === toDelete.id) cancelEdit()
      reports.reload()
    }
  }

  const noProject = context.data !== null && projects.length === 0 && !editing

  return (
    <>
      <PageHeader
        title="Laporan Harian Saya"
        subtitle={`Isi pekerjaan hari ini (${formatDate(today)}) sebelum pulang. Penanggung jawab yang kamu pilih akan mengonfirmasinya.`}
      />

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SummaryTile label="Laporan hari ini" value={String(todays.length)} />
        <SummaryTile label="Menunggu konfirmasi hari ini" value={String(pendingToday)} />
        <SummaryTile
          label={`Bonus point (${range === 'today' ? 'hari ini' : `${range} hari`})`}
          value={`+${totalBonus}`}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <DataCard title={editing ? 'Ubah Laporan' : 'Isi Laporan Hari Ini'} className="lg:col-span-2">
          {context.loading && !context.data ? (
            <p className="text-sm text-muted-foreground">Memuat project…</p>
          ) : context.error ? (
            <p className="text-sm text-destructive">{context.error}</p>
          ) : noProject ? (
            <EmptyState
              icon={ClipboardList}
              title="Belum ada project aktif"
              description="Kamu belum ditugaskan di project mana pun hari ini. Hubungi HR/PM untuk dimasukkan ke project."
              className="py-10"
            />
          ) : (
            <form onSubmit={onSubmit} className="space-y-3">
              <div>
                <label htmlFor="dr-project" className="text-sm font-medium text-foreground">
                  Project
                </label>
                <select
                  id="dr-project"
                  value={form.projectId}
                  disabled={!!editing}
                  onChange={(e) => setForm((f) => ({ ...f, projectId: e.target.value, phaseId: '' }))}
                  className={INPUT_CLASS}
                >
                  <option value="">Pilih project</option>
                  {editing && !projects.some((p) => p.projectId === editing.projectId) && (
                    <option value={editing.projectId}>{editing.projectNama}</option>
                  )}
                  {projects.map((p) => (
                    <option key={p.projectId} value={p.projectId}>
                      {p.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="dr-phase" className="text-sm font-medium text-foreground">
                  Tahapan project
                </label>
                <select
                  id="dr-phase"
                  value={form.phaseId}
                  disabled={!form.projectId}
                  onChange={(e) => setForm((f) => ({ ...f, phaseId: e.target.value }))}
                  className={INPUT_CLASS}
                >
                  <option value="">{form.projectId && phases.length === 0 ? 'Project ini belum punya tahapan' : 'Pilih tahapan'}</option>
                  {phases.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="dr-pekerjaan" className="text-sm font-medium text-foreground">
                  Yang dikerjakan hari ini
                </label>
                <textarea
                  id="dr-pekerjaan"
                  rows={3}
                  maxLength={1000}
                  value={form.pekerjaan}
                  onChange={(e) => setForm((f) => ({ ...f, pekerjaan: e.target.value }))}
                  placeholder="mis. Fitting bracket di blok 3 sisi kiri"
                  className={TEXTAREA_CLASS}
                />
              </div>

              <div>
                <label htmlFor="dr-target" className="text-sm font-medium text-foreground">
                  Target
                </label>
                <input
                  id="dr-target"
                  maxLength={200}
                  value={form.target}
                  onChange={(e) => setForm((f) => ({ ...f, target: e.target.value }))}
                  placeholder="mis. 10 pcs bracket / 5 meter las fillet"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="dr-pj" className="text-sm font-medium text-foreground">
                  Penanggung jawab
                </label>
                <select
                  id="dr-pj"
                  value={form.penanggungJawabId}
                  onChange={(e) => setForm((f) => ({ ...f, penanggungJawabId: e.target.value }))}
                  className={INPUT_CLASS}
                >
                  <option value="">Pilih penanggung jawab</option>
                  {reviewers.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nama} — {ROLE_LABELS[r.role] ?? r.role}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-muted-foreground">
                  Pilih HR/PM, Supervisor, atau Admin yang mengawasi pekerjaanmu hari ini.
                </p>
              </div>

              {message && (
                <p className={message.kind === 'ok' ? 'text-sm text-status-ongoing' : 'text-sm text-destructive'}>
                  {message.text}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                {editing && (
                  <button type="button" onClick={cancelEdit} className={SECONDARY_BUTTON}>
                    Batal
                  </button>
                )}
                <button type="submit" disabled={saving} className={PRIMARY_BUTTON}>
                  <Send className="size-4" />
                  {saving ? 'Mengirim…' : editing ? 'Simpan & kirim ulang' : 'Kirim laporan'}
                </button>
              </div>
            </form>
          )}
        </DataCard>

        <DataCard
          title="Riwayat Laporan"
          action={<RangeTabs value={range} onChange={setRange} />}
          className="lg:col-span-3"
        >
          {reports.error ? (
            <p className="text-sm text-destructive">{reports.error}</p>
          ) : reports.loading && !reports.data ? (
            <p className="text-sm text-muted-foreground">Memuat laporan…</p>
          ) : grouped.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada laporan di rentang ini.</p>
          ) : (
            <div className="space-y-5">
              {grouped.map(([tanggal, items]) => (
                <div key={tanggal}>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {tanggal === today ? 'Hari ini' : formatDate(tanggal)}
                  </p>
                  <div className="space-y-3">
                    {items.map((r) => (
                      <ReportItem
                        key={r.id}
                        report={r}
                        onEdit={r.status !== 'Dikonfirmasi' ? () => startEdit(r) : undefined}
                        onDelete={r.status !== 'Dikonfirmasi' ? () => setToDelete(r) : undefined}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </DataCard>
      </div>

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        title="Hapus laporan ini?"
        description="Laporan yang belum dikonfirmasi bisa dihapus. Tindakan ini tidak dapat dibatalkan."
        onConfirm={() => void confirmDelete()}
      />
    </>
  )
}

function SummaryTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-xl font-bold text-foreground">{value}</p>
    </div>
  )
}

function ReportItem({
  report,
  onEdit,
  onDelete,
}: {
  report: DailyReport
  onEdit?: () => void
  onDelete?: () => void
}) {
  return (
    <div className="rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">
            {report.projectNama} <span className="text-muted-foreground">· {report.phaseNama ?? 'Tahapan dihapus'}</span>
          </p>
          <p className="mt-1 whitespace-pre-line text-sm text-foreground">{report.pekerjaan}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <ReportStatusBadge status={report.status} />
          {report.status === 'Dikonfirmasi' && <ScoreBadge value={report.nilai} emptyLabel='' />}
          <BonusBadge value={report.bonusPoint} />
        </div>
      </div>
      <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
        <div>
          <dt className="inline text-muted-foreground">Target: </dt>
          <dd className="inline text-foreground">{report.target}</dd>
        </div>
        <div>
          <dt className="inline text-muted-foreground">Penanggung jawab: </dt>
          <dd className="inline text-foreground">{report.penanggungJawabNama ?? '-'}</dd>
        </div>
      </dl>
      {report.catatanPj && (
        <p className="mt-2 rounded-md bg-muted px-2.5 py-1.5 text-xs text-foreground">
          <span className="font-medium">Catatan PJ:</span> {report.catatanPj}
        </p>
      )}
      {(onEdit || onDelete) && (
        <div className="mt-2 flex justify-end gap-1">
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10"
            >
              <Pencil className="size-3.5" />
              {report.status === 'Ditolak' ? 'Perbaiki' : 'Ubah'}
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="size-3.5" />
              Hapus
            </button>
          )}
        </div>
      )}
    </div>
  )
}

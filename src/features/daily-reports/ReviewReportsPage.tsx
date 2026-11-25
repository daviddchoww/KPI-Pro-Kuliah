import { Check, ClipboardCheck, RotateCcw, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { DataCard } from '@/components/common/DataCard'
import { EmptyState } from '@/components/common/EmptyState'
import { ScoreBadge } from '@/components/common/ScoreBadge'
import { PageHeader } from '@/components/layout/PageHeader'
import { Dialog } from '@/components/ui/dialog'
import { inlineInputClass } from '@/components/ui/field'
import { usePermissions } from '@/data/authStore'
import {
  MAX_BONUS_POINT,
  fetchReviewReports,
  reviewReports,
  todayWib,
  useAsyncData,
  type ReviewDecision,
} from '@/data/repositories/dailyReports'
import type { DailyReport, DailyReportStatus } from '@/data/types'
import { cn } from '@/lib/cn'
import { formatDate } from '@/lib/format'
import { ScoreInput } from '@/features/daily-reports/ScoreInput'
import {
  BonusBadge,
  TEXTAREA_CLASS,
  PRIMARY_BUTTON,
  RangeTabs,
  ReportStatusBadge,
  rangeFrom,
  SECONDARY_BUTTON,
  type RangeKey,
} from '@/features/daily-reports/ReportStatusBadge'

type StatusFilter = DailyReportStatus | 'Semua'
const STATUS_FILTERS: StatusFilter[] = ['Menunggu', 'Dikonfirmasi', 'Ditolak', 'Semua']

interface DecisionTarget {
  reports: DailyReport[]
  status: 'Dikonfirmasi' | 'Ditolak' | 'Menunggu'
}

export function ReviewReportsPage() {
  const { isAdmin } = usePermissions()
  const today = todayWib()
  const [range, setRange] = useState<RangeKey>('today')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('Menunggu')
  const [showAll, setShowAll] = useState(false)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [decision, setDecision] = useState<DecisionTarget | null>(null)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  const from = rangeFrom(range, today)
  const all = isAdmin && showAll
  const reports = useAsyncData(() => fetchReviewReports(from, today, all), [from, today, all])

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (reports.data ?? []).filter(
      (r) =>
        (statusFilter === 'Semua' || r.status === statusFilter) &&
        (!q ||
          r.employeeNama?.toLowerCase().includes(q) ||
          r.projectNama?.toLowerCase().includes(q) ||
          r.phaseNama?.toLowerCase().includes(q)),
    )
  }, [reports.data, statusFilter, search])

  const counts = useMemo(() => {
    const c: Record<DailyReportStatus, number> = { Menunggu: 0, Dikonfirmasi: 0, Ditolak: 0 }
    for (const r of reports.data ?? []) c[r.status] += 1
    return c
  }, [reports.data])

  const selectable = rows.filter((r) => r.status === 'Menunggu')
  const selectedRows = selectable.filter((r) => selected.has(r.id))
  const allSelected = selectable.length > 0 && selectedRows.length === selectable.length

  function toggle(id: string) {
    setSelected((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(selectable.map((r) => r.id)))
  }

  async function applyDecision(d: ReviewDecision, targets: DailyReport[]) {
    const result = await reviewReports(
      targets.map((r) => r.id),
      d,
    )
    setDecision(null)
    if (!result.ok) {
      setNotice({ kind: 'error', text: result.message })
      return
    }
    const label = d.status === 'Dikonfirmasi' ? 'dikonfirmasi' : d.status === 'Ditolak' ? 'ditolak' : 'dikembalikan ke Menunggu'
    setNotice(
      result.data < targets.length
        ? { kind: 'error', text: `${result.data} dari ${targets.length} laporan ${label}. Sisanya bukan tanggung jawab Anda.` }
        : { kind: 'ok', text: `${result.data} laporan ${label}.` },
    )
    setSelected(new Set())
    reports.reload()
  }

  return (
    <>
      <PageHeader
        title="Konfirmasi Laporan Harian"
        subtitle="Laporan karyawan yang memilih Anda sebagai penanggung jawab. Konfirmasi sebelum jam pulang, beri nilai 0–100 (dirata-rata jadi nilai tahapan & project), dan bonus point (1–30) untuk pekerjaan tersulit."
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <RangeTabs value={range} onChange={setRange} />
        <div className="inline-flex flex-wrap gap-1">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setStatusFilter(s)
                setSelected(new Set())
              }}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium',
                statusFilter === s
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border text-muted-foreground hover:text-foreground',
              )}
            >
              {s}
              {s !== 'Semua' && <span className="ml-1 opacity-70">({counts[s]})</span>}
            </button>
          ))}
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari karyawan / project / tahapan"
          className={cn(inlineInputClass, 'min-w-0 flex-1 sm:max-w-xs')}
        />
        {isAdmin && (
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={showAll}
              onChange={(e) => setShowAll(e.target.checked)}
              className="accent-primary"
            />
            Tampilkan semua laporan (Admin)
          </label>
        )}
      </div>

      {notice && (
        <p
          className={cn(
            'mb-4 rounded-lg px-3 py-2 text-sm',
            notice.kind === 'ok' ? 'bg-status-ongoing/10 text-status-ongoing' : 'bg-destructive/10 text-destructive',
          )}
        >
          {notice.text}
        </p>
      )}

      <DataCard
        title={`${rows.length} laporan`}
        action={
          selectable.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <input type="checkbox" checked={allSelected} onChange={toggleAll} className="accent-primary" />
                Pilih semua yang menunggu
              </label>
              <button
                type="button"
                disabled={selectedRows.length === 0}
                onClick={() => setDecision({ reports: selectedRows, status: 'Dikonfirmasi' })}
                className={cn(PRIMARY_BUTTON, 'px-3 py-1.5 text-xs')}
              >
                <Check className="size-3.5" />
                Konfirmasi {selectedRows.length > 0 ? `(${selectedRows.length})` : ''}
              </button>
            </div>
          )
        }
      >
        {reports.error ? (
          <p className="text-sm text-destructive">{reports.error}</p>
        ) : reports.loading && !reports.data ? (
          <p className="text-sm text-muted-foreground">Memuat laporan…</p>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title={statusFilter === 'Menunggu' ? 'Tidak ada laporan yang menunggu' : 'Tidak ada laporan'}
            description="Laporan baru muncul di sini setelah karyawan memilih Anda sebagai penanggung jawab."
            className="py-10"
          />
        ) : (
          <div className="divide-y divide-border">
            {rows.map((r) => (
              <div key={r.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <div className="w-5 shrink-0 pt-0.5">
                  {r.status === 'Menunggu' && (
                    <input
                      type="checkbox"
                      aria-label={`Pilih laporan ${r.employeeNama}`}
                      checked={selected.has(r.id)}
                      onChange={() => toggle(r.id)}
                      className="accent-primary"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="text-sm font-semibold text-foreground">{r.employeeNama}</p>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(r.tanggal)} · {r.projectNama} · {r.phaseNama ?? 'Tahapan dihapus'}
                    </span>
                    <ReportStatusBadge status={r.status} />
                    {r.status === 'Dikonfirmasi' && <ScoreBadge value={r.nilai} emptyLabel='' />}
                    <BonusBadge value={r.bonusPoint} />
                  </div>
                  <p className="mt-1 whitespace-pre-line text-sm text-foreground">{r.pekerjaan}</p>
                  <p className="mt-1 text-xs">
                    <span className="text-muted-foreground">Target: </span>
                    <span className="font-medium text-foreground">{r.target}</span>
                    {all && (
                      <span className="text-muted-foreground"> · PJ: {r.penanggungJawabNama ?? '-'}</span>
                    )}
                  </p>
                  {r.catatanPj && (
                    <p className="mt-1.5 rounded-md bg-muted px-2.5 py-1 text-xs text-foreground">
                      <span className="font-medium">Catatan:</span> {r.catatanPj}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 flex-col gap-1.5 sm:flex-row sm:items-start">
                  {r.status === 'Menunggu' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setDecision({ reports: [r], status: 'Dikonfirmasi' })}
                        className={cn(PRIMARY_BUTTON, 'px-3 py-1.5 text-xs')}
                      >
                        <Check className="size-3.5" />
                        Konfirmasi
                      </button>
                      <button
                        type="button"
                        onClick={() => setDecision({ reports: [r], status: 'Ditolak' })}
                        className={cn(SECONDARY_BUTTON, 'px-3 py-1.5 text-xs text-destructive')}
                      >
                        <X className="size-3.5" />
                        Tolak
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setDecision({ reports: [r], status: r.status === 'Dikonfirmasi' ? 'Dikonfirmasi' : 'Menunggu' })}
                      className={cn(SECONDARY_BUTTON, 'px-3 py-1.5 text-xs')}
                    >
                      <RotateCcw className="size-3.5" />
                      {r.status === 'Dikonfirmasi' ? 'Ubah nilai/bonus' : 'Batalkan penolakan'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </DataCard>

      {decision && (
        <DecisionDialog
          target={decision}
          onCancel={() => setDecision(null)}
          onSubmit={(d) => void applyDecision(d, decision.reports)}
        />
      )}
    </>
  )
}

function DecisionDialog({
  target,
  onCancel,
  onSubmit,
}: {
  target: DecisionTarget
  onCancel: () => void
  onSubmit: (d: ReviewDecision) => void
}) {
  const single = target.reports.length === 1 ? target.reports[0] : null
  const [bonus, setBonus] = useState(single?.status === 'Dikonfirmasi' ? single.bonusPoint : 0)
  // Nilai laporan (0019): wajib saat konfirmasi; kosong = belum diisi.
  const [nilai, setNilai] = useState<number | null>(single?.nilai ?? null)
  const [catatan, setCatatan] = useState(single?.catatanPj ?? '')
  const [busy, setBusy] = useState(false)
  const confirming = target.status === 'Dikonfirmasi'
  const reverting = target.status === 'Menunggu'
  const nilaiMissing = confirming && nilai === null

  const title = reverting
    ? 'Kembalikan ke Menunggu?'
    : confirming
      ? single
        ? `Konfirmasi laporan ${single.employeeNama}`
        : `Konfirmasi ${target.reports.length} laporan`
      : `Tolak laporan ${single?.employeeNama ?? ''}`

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onCancel()}
      title={title}
      description={
        reverting
          ? 'Laporan akan kembali menunggu keputusan Anda.'
          : confirming
            ? 'Beri nilai 0–100 untuk hasil kerja hari ini; nilai ini dirata-rata menjadi nilai tahapan dan nilai project. Bonus point (opsional) untuk pekerjaan yang sulit.'
            : 'Tulis alasannya supaya karyawan bisa memperbaiki dan mengirim ulang laporannya.'
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!confirming && !reverting && !catatan.trim()) return
          if (nilaiMissing) return
          setBusy(true)
          onSubmit({
            status: target.status,
            bonusPoint: confirming ? bonus : 0,
            nilai: confirming ? nilai : null,
            catatanPj: catatan,
          })
        }}
        className="space-y-4"
      >
        {single && (
          <div className="rounded-lg bg-muted px-3 py-2 text-xs text-foreground">
            <p className="whitespace-pre-line">{single.pekerjaan}</p>
            <p className="mt-1 text-muted-foreground">Target: {single.target}</p>
          </div>
        )}

        {confirming && (
          <ScoreInput value={nilai} onChange={setNilai} multiple={!single} />
        )}

        {confirming && (
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="bonus-range" className="text-sm font-medium text-foreground">
                Bonus point
              </label>
              <input
                type="number"
                min={0}
                max={MAX_BONUS_POINT}
                value={bonus}
                onChange={(e) => setBonus(Math.min(MAX_BONUS_POINT, Math.max(0, Number(e.target.value) || 0)))}
                aria-label="Bonus point (angka)"
                className={cn(inlineInputClass, 'h-9 w-16 px-2 text-right')}
              />
            </div>
            <input
              id="bonus-range"
              type="range"
              min={0}
              max={MAX_BONUS_POINT}
              value={bonus}
              onChange={(e) => setBonus(Number(e.target.value))}
              className="mt-2 w-full accent-primary"
            />
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>0 (tanpa bonus)</span>
              <span>{MAX_BONUS_POINT} (tersulit)</span>
            </div>
          </div>
        )}

        {!reverting && (
          <div>
            <label htmlFor="catatan-pj" className="text-sm font-medium text-foreground">
              Catatan {confirming ? '(opsional)' : '(wajib)'}
            </label>
            <textarea
              id="catatan-pj"
              rows={2}
              maxLength={500}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder={confirming ? 'mis. Area sempit, bracket ukuran besar' : 'mis. Target tidak sesuai dengan yang dikerjakan'}
              className={TEXTAREA_CLASS}
            />
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className={SECONDARY_BUTTON}>
            Batal
          </button>
          <button
            type="submit"
            disabled={busy || nilaiMissing || (!confirming && !reverting && !catatan.trim())}
            className={cn(PRIMARY_BUTTON, !confirming && !reverting && 'bg-destructive hover:bg-destructive/90')}
          >
            {reverting ? 'Kembalikan' : confirming ? 'Konfirmasi' : 'Tolak laporan'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

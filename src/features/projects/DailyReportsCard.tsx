import { ClipboardList } from 'lucide-react'
import { useMemo, useState } from 'react'
import { DataCard } from '@/components/common/DataCard'
import { useEmployees } from '@/data/repositories/employees'
import { fetchProjectReports, todayWib, useAsyncData } from '@/data/repositories/dailyReports'
import { ScoreBadge } from '@/components/common/ScoreBadge'
import { usePhasesByProject } from '@/data/repositories/phases'
import type { DailyReport, Project } from '@/data/types'
import { cn } from '@/lib/cn'
import { formatDate, formatScore } from '@/lib/format'
import {
  BonusBadge,
  RangeTabs,
  ReportStatusBadge,
  rangeFrom,
  type RangeKey,
} from '@/features/daily-reports/ReportStatusBadge'

type View = 'tahapan' | 'karyawan'

interface EmployeeSummary {
  employeeId: string
  nama: string
  laporan: number
  dikonfirmasi: number
  menunggu: number
  ditolak: number
  bonus: number
  totalNilai: number
}

/**
 * Laporan harian di project ini (Admin & HR/PM). Dua tampilan: per tahapan
 * (apa yang dikerjakan siapa) dan rekap per karyawan (jumlah laporan
 * terkonfirmasi & total bonus point) sebagai bahan penilaian KPI.
 */
export function DailyReportsCard({ project }: { project: Project }) {
  const employees = useEmployees()
  const phases = usePhasesByProject(project.id)
  const today = todayWib()
  const [range, setRange] = useState<RangeKey>('today')
  const [view, setView] = useState<View>('tahapan')
  const from = rangeFrom(range, today)
  const reports = useAsyncData(() => fetchProjectReports(project.id, from, today), [project.id, from, today])

  const nameOf = (id: string | null) => employees.find((e) => e.id === id)?.nama ?? '-'
  const rows = useMemo(() => reports.data ?? [], [reports.data])

  const byPhase = useMemo(() => {
    const groups = phases.map((ph) => ({ id: ph.id, nama: ph.nama, items: [] as DailyReport[] }))
    const orphan = { id: 'none', nama: 'Tanpa tahapan', items: [] as DailyReport[] }
    for (const r of rows) {
      const g = groups.find((x) => x.id === r.phaseId) ?? orphan
      g.items.push(r)
    }
    return [...groups, orphan].filter((g) => g.items.length > 0)
  }, [rows, phases])

  const summary = useMemo(() => {
    const map = new Map<string, EmployeeSummary>()
    for (const r of rows) {
      const s = map.get(r.employeeId) ?? {
        employeeId: r.employeeId,
        nama: employees.find((e) => e.id === r.employeeId)?.nama ?? '-',
        laporan: 0,
        dikonfirmasi: 0,
        menunggu: 0,
        ditolak: 0,
        bonus: 0,
        totalNilai: 0,
      }
      s.laporan += 1
      if (r.status === 'Dikonfirmasi') {
        s.dikonfirmasi += 1
        s.bonus += r.bonusPoint
        s.totalNilai += r.nilai ?? 0
      } else if (r.status === 'Menunggu') s.menunggu += 1
      else s.ditolak += 1
      map.set(r.employeeId, s)
    }
    return [...map.values()].sort((a, b) => b.bonus - a.bonus || b.dikonfirmasi - a.dikonfirmasi)
  }, [rows, employees])

  const reported = new Set(rows.map((r) => r.employeeId))
  const belumLapor =
    range === 'today'
      ? employees.filter(
          (e) => project.memberIds.includes(e.id) && e.role === 'employee' && !reported.has(e.id),
        )
      : []
  const menunggu = rows.filter((r) => r.status === 'Menunggu').length

  return (
    <DataCard
      title="Laporan Harian"
      action={
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border p-0.5">
            {(['tahapan', 'karyawan'] as View[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={cn(
                  'rounded-md px-3 py-1 text-xs font-medium',
                  view === v ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {v === 'tahapan' ? 'Per tahapan' : 'Rekap karyawan'}
              </button>
            ))}
          </div>
          <RangeTabs value={range} onChange={setRange} />
        </div>
      }
    >
      <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <ClipboardList className="size-4" />
          <span className="font-medium text-foreground">{rows.length}</span> laporan
        </span>
        <span>
          <span className="font-medium text-foreground">{menunggu}</span> menunggu konfirmasi
        </span>
        {range === 'today' && (
          <span>
            <span className="font-medium text-foreground">{belumLapor.length}</span> anggota belum lapor hari ini
          </span>
        )}
      </div>

      {belumLapor.length > 0 && (
        <p className="mb-3 rounded-lg bg-warning/10 px-3 py-2 text-xs text-warning-foreground">
          Belum lapor: {belumLapor.map((e) => e.nama).join(', ')}
        </p>
      )}

      {reports.error ? (
        <p className="text-sm text-destructive">{reports.error}</p>
      ) : reports.loading && !reports.data ? (
        <p className="text-sm text-muted-foreground">Memuat laporan…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada laporan di rentang ini.</p>
      ) : view === 'karyawan' ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="py-2 pr-3 font-medium">Karyawan</th>
                <th className="py-2 pr-3 text-right font-medium">Laporan</th>
                <th className="py-2 pr-3 text-right font-medium">Dikonfirmasi</th>
                <th className="py-2 pr-3 text-right font-medium">Menunggu</th>
                <th className="py-2 pr-3 text-right font-medium">Ditolak</th>
                <th className="py-2 pr-3 text-right font-medium">Rata-rata nilai</th>
                <th className="py-2 text-right font-medium">Bonus point</th>
              </tr>
            </thead>
            <tbody>
              {summary.map((s) => (
                <tr key={s.employeeId} className="border-b border-border last:border-0">
                  <td className="py-2 pr-3 text-foreground">{s.nama}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{s.laporan}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{s.dikonfirmasi}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{s.menunggu}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{s.ditolak}</td>
                  <td className="py-2 pr-3 text-right font-semibold tabular-nums text-foreground">
                    {s.dikonfirmasi > 0 ? formatScore(s.totalNilai / s.dikonfirmasi) : '–'}
                  </td>
                  <td className="py-2 text-right font-semibold tabular-nums text-primary">+{s.bonus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-5">
          {byPhase.map((g) => (
            <div key={g.id}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {g.nama} ({g.items.length})
                </p>
                {phases.some((p) => p.id === g.id) && (
                  <ScoreBadge
                    label="Nilai tahapan"
                    value={phases.find((p) => p.id === g.id)?.nilai}
                  />
                )}
              </div>
              <div className="space-y-2">
                {g.items.map((r) => (
                  <div key={r.id} className="rounded-lg border border-border p-3">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="text-sm font-medium text-foreground">{nameOf(r.employeeId)}</p>
                      {range !== 'today' && (
                        <span className="text-xs text-muted-foreground">{formatDate(r.tanggal)}</span>
                      )}
                      <ReportStatusBadge status={r.status} />
                      {r.status === 'Dikonfirmasi' && <ScoreBadge value={r.nilai} emptyLabel='' />}
                      <BonusBadge value={r.bonusPoint} />
                    </div>
                    <p className="mt-1 whitespace-pre-line text-sm text-foreground">{r.pekerjaan}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Target: <span className="text-foreground">{r.target}</span> · PJ: {nameOf(r.penanggungJawabId)}
                    </p>
                    {r.catatanPj && <p className="mt-1 text-xs text-muted-foreground">Catatan: {r.catatanPj}</p>}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </DataCard>
  )
}

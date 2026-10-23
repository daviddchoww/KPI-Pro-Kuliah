import { AlertTriangle, Check, UserPlus, X } from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '@/components/common/Avatar'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataCard } from '@/components/common/DataCard'
import { useEmployees } from '@/data/repositories/employees'
import {
  approveSignup,
  rejectSignup,
  useSignupRequests,
  type DecisionResult,
} from '@/data/repositories/signupRequests'
import type { Employee, SignupRequest } from '@/data/types'
import { formatDate } from '@/lib/format'

// Nilai select: 'new' = karyawan baru, selain itu id karyawan yang ditautkan.
type Choice = 'new' | string

interface PendingAction {
  request: SignupRequest
  kind: 'approve' | 'reject'
  choice: Choice
}

/**
 * Antrean akun hasil Sign Up (khusus Admin). Akun baru tidak pernah langsung
 * tertaut ke karyawan — kalau emailnya cocok, kecocokan itu hanya klaim yang
 * harus dikonfirmasi di sini (migrations/0010). Setiap keputusan lewat dialog
 * konfirmasi.
 */
export function PendingApprovalCard() {
  const requests = useSignupRequests()
  const employees = useEmployees()
  const [choices, setChoices] = useState<Record<string, Choice>>({})
  const [pending, setPending] = useState<PendingAction | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'warning'; text: string } | null>(null)

  if (requests.length === 0) return null

  // Hanya karyawan yang belum punya akun login yang bisa ditautkan.
  const linkable = employees.filter((e) => !e.authUserId)

  function defaultChoice(request: SignupRequest): Choice {
    const matched = linkable.find((e) => e.id === request.matchedEmployeeId)
    return matched ? matched.id : 'new'
  }

  function choiceFor(request: SignupRequest): Choice {
    return choices[request.id] ?? defaultChoice(request)
  }

  function emailTaken(request: SignupRequest): boolean {
    return employees.some((e) => e.email.toLowerCase() === request.email.toLowerCase())
  }

  async function runPending() {
    if (!pending) return
    const { request, kind, choice } = pending
    setBusyId(request.id)
    setFeedback(null)
    const result: DecisionResult =
      kind === 'reject'
        ? await rejectSignup(request)
        : await approveSignup(request, choice === 'new' ? null : choice)
    setBusyId(null)
    if (!result.ok) setFeedback({ tone: 'error', text: result.message })
    else if (result.warning) setFeedback({ tone: 'warning', text: result.warning })
  }

  function describe(action: PendingAction, target: Employee | undefined): { title: string; description: string } {
    const { request, kind, choice } = action
    if (kind === 'reject') {
      return {
        title: `Tolak pendaftaran "${request.nama}"?`,
        description: `Akun login ${request.email} akan dihapus dan tidak bisa melihat data apa pun.`,
      }
    }
    if (choice === 'new') {
      return {
        title: `Setujui "${request.nama}" sebagai karyawan baru?`,
        description: `Akun ${request.email} dibuatkan data karyawan baru dengan role Karyawan dan langsung bisa melihat data.`,
      }
    }
    return {
      title: `Tautkan akun ke "${target?.nama ?? 'karyawan'}"?`,
      description: `Akun ${request.email} akan mewarisi data & role ${target?.nama ?? 'karyawan tersebut'}. Pastikan pemilik akun benar orang yang sama.`,
    }
  }

  const dialogText = pending
    ? describe(pending, employees.find((e) => e.id === pending.choice))
    : null

  return (
    <DataCard title={`Menunggu Persetujuan (${requests.length})`} className="mb-6 border-amber-500/40">
      <p className="mb-4 flex items-start gap-2 text-sm text-muted-foreground">
        <UserPlus className="mt-0.5 size-4 shrink-0" />
        Akun ini mendaftar sendiri dan belum bisa melihat data. Email yang cocok dengan data
        karyawan BUKAN bukti kepemilikan — konfirmasi dulu ke orangnya sebelum menautkan.
      </p>

      {feedback && (
        <p
          className={
            feedback.tone === 'error'
              ? 'mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive'
              : 'mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-700'
          }
        >
          {feedback.text}
        </p>
      )}

      <div className="space-y-3">
        {requests.map((request) => {
          const matched = employees.find((e) => e.id === request.matchedEmployeeId)
          const choice = choiceFor(request)
          const busy = busyId === request.id
          return (
            <div key={request.id} className="space-y-3 rounded-lg border border-border p-3">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={request.nama} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{request.nama}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {request.email} · daftar {formatDate(request.createdAt)}
                  </p>
                </div>
              </div>

              {matched && (
                <p className="flex items-start gap-1.5 text-xs text-amber-700">
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                  Mengklaim email karyawan <span className="font-medium">{matched.nama}</span>
                  {matched.authUserId ? ' (karyawan itu sudah punya akun lain).' : '.'}
                </p>
              )}

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <select
                  aria-label={`Tindakan untuk ${request.nama}`}
                  value={choice}
                  onChange={(e) => setChoices((c) => ({ ...c, [request.id]: e.target.value }))}
                  className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="new" disabled={emailTaken(request)}>
                    Setujui sebagai karyawan baru{emailTaken(request) ? ' (email sudah dipakai)' : ''}
                  </option>
                  {linkable.map((e) => (
                    <option key={e.id} value={e.id}>
                      Tautkan ke {e.nama}
                      {e.id === request.matchedEmployeeId ? ' (email cocok)' : ''}
                    </option>
                  ))}
                </select>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    disabled={busy || (choice === 'new' && emailTaken(request))}
                    onClick={() => setPending({ request, kind: 'approve', choice })}
                    className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Check className="size-4" />
                    {choice === 'new' ? 'Setujui' : 'Tautkan'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setPending({ request, kind: 'reject', choice })}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <X className="size-4" />
                    Tolak
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null)
        }}
        title={dialogText?.title ?? ''}
        description={dialogText?.description}
        confirmLabel={pending?.kind === 'reject' ? 'Tolak' : pending?.choice === 'new' ? 'Setujui' : 'Tautkan'}
        destructive={pending?.kind === 'reject'}
        onConfirm={() => void runPending()}
      />
    </DataCard>
  )
}

import { useKpiStore } from '@/data/store'
import { supabase } from '@/lib/supabaseClient'
import { toErrorMessage } from '@/lib/supabaseError'

/**
 * Store lokal (Zustand, di-persist ke localStorage) tetap jadi sumber data
 * untuk semua komponen — fungsi di sini cuma menulis perubahan yang sama ke
 * Supabase di belakang layar (fire-and-forget) supaya datanya bisa diakses
 * lintas device. UI tidak diblokir menunggu jaringan.
 *
 * Kalau tulisan gagal, operasinya disimpan ke `syncQueue` (ikut di-persist ke
 * localStorage) supaya bisa dicoba ulang lewat tombol "Coba lagi" di banner,
 * dan supaya reload berikutnya tidak diam-diam menimpa perubahan yang belum
 * sempat terkirim dengan data lama dari server (lihat App.tsx).
 */

export type TableName =
  | 'employees'
  | 'projects'
  | 'project_phases'
  | 'man_hours'
  | 'contributions'
  | 'kpi_criteria'
  | 'kpi_assessments'
  | 'audit_log'

// Bentuk sebelum diberi `id` antrean — dipisah dari SyncQueueItem karena
// `Omit` tidak mendistribusikan union diskriminasi ini dengan benar.
type SyncQueueDraft =
  | { table: TableName; op: 'insert'; rows: object[] }
  | { table: TableName; op: 'update'; recordId: string; patch: object }
  | { table: TableName; op: 'delete'; recordId: string }

export type SyncQueueItem = SyncQueueDraft & { id: string }

function enqueue(item: SyncQueueDraft): void {
  useKpiStore.getState().enqueueSyncOp({ ...item, id: crypto.randomUUID() })
}

function reportFailure(
  operation: string,
  table: TableName,
  error: unknown,
  queueItem: SyncQueueDraft,
): void {
  const message = toErrorMessage(error)
  console.error(`[supabase] Gagal ${operation} ${table}:`, message)
  enqueue(queueItem)
  useKpiStore.getState().setSyncStatus('error', message)
}

export function syncInsert(table: TableName, rows: object | object[]): void {
  const rowsArray = Array.isArray(rows) ? rows : [rows]
  void supabase
    .from(table)
    .insert(rows as never)
    .then(({ error }) => {
      if (error) reportFailure('insert ke', table, error, { table, op: 'insert', rows: rowsArray })
    })
}

export function syncUpdate(table: TableName, id: string, patch: object): void {
  void supabase
    .from(table)
    .update(patch as never)
    .eq('id', id)
    .then(({ error }) => {
      if (error) {
        reportFailure('update', table, error, { table, op: 'update', recordId: id, patch })
      }
    })
}

export function syncDelete(table: TableName, id: string): void {
  void supabase
    .from(table)
    .delete()
    .eq('id', id)
    .then(({ error }) => {
      if (error) reportFailure('delete', table, error, { table, op: 'delete', recordId: id })
    })
}

/**
 * Jalankan ulang satu item antrean. Insert dikirim lewat `upsert` (bukan
 * `insert`) supaya aman diulang kalau ternyata percobaan pertama sempat
 * sukses di server tapi responsnya yang gagal sampai ke browser.
 *
 * `ignoreDuplicates` (ON CONFLICT DO NOTHING) wajib: upsert biasa (DO UPDATE)
 * butuh hak SELECT semua kolom, padahal kolom email di employees & audit_log
 * dicabut dari SELECT (migrations/0008) — tanpa ini retry kedua tabel itu
 * selalu ditolak "permission denied" dan antreannya macet selamanya.
 */
async function runQueueItem(item: SyncQueueItem): Promise<{ error: unknown }> {
  switch (item.op) {
    case 'insert':
      return supabase
        .from(item.table)
        .upsert(item.rows as never, { onConflict: 'id', ignoreDuplicates: true })
    case 'update':
      return supabase.from(item.table).update(item.patch as never).eq('id', item.recordId)
    case 'delete':
      return supabase.from(item.table).delete().eq('id', item.recordId)
  }
}

/**
 * Coba kirim ulang seluruh perubahan yang gagal tersimpan. Dipanggil dari
 * tombol "Coba lagi" di SyncStatusBanner dan otomatis sekali saat aplikasi
 * dibuka kalau ada antrean tersisa dari sesi sebelumnya.
 */
export async function retryPendingSync(): Promise<void> {
  const { syncQueue, dequeueSyncOp, setSyncStatus } = useKpiStore.getState()
  if (syncQueue.length === 0) return

  let lastError: string | null = null
  for (const item of syncQueue) {
    const { error } = await runQueueItem(item)
    if (error) {
      lastError = toErrorMessage(error)
      console.error(`[supabase] Retry ${item.op} ${item.table} masih gagal:`, lastError)
      continue
    }
    dequeueSyncOp(item.id)
  }

  const remaining = useKpiStore.getState().syncQueue.length
  if (remaining === 0) {
    setSyncStatus('online', null)
  } else {
    setSyncStatus('error', lastError ?? `${remaining} perubahan masih gagal terkirim.`)
  }
}

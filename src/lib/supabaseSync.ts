import { useKpiStore } from '@/data/store'
import { supabase } from '@/lib/supabaseClient'
import { toErrorMessage } from '@/lib/supabaseError'

/**
 * Store lokal (Zustand, di-persist ke localStorage) tetap jadi sumber data
 * untuk semua komponen — fungsi di sini cuma menulis perubahan yang sama ke
 * Supabase di belakang layar (fire-and-forget) supaya datanya bisa diakses
 * lintas device. UI tidak diblokir menunggu jaringan.
 *
 * Kalau tulisan gagal, statusnya dicatat ke store supaya banner di AppLayout
 * memberi tahu user bahwa perubahannya baru tersimpan di perangkat ini.
 * Sebelumnya kegagalan hanya masuk console, jadi user mengira datanya aman.
 */

type TableName =
  | 'employees'
  | 'projects'
  | 'project_phases'
  | 'expenses'
  | 'contributions'
  | 'kpi_criteria'
  | 'kpi_assessments'
  | 'audit_log'

function reportFailure(operation: string, table: TableName, error: unknown): void {
  const message = toErrorMessage(error)
  console.error(`[supabase] Gagal ${operation} ${table}:`, message)

  // Saat memuat sudah ketahuan offline, jangan turunkan statusnya jadi 'error'
  // — banner offline sudah menjelaskan situasinya dengan lebih tepat.
  if (useKpiStore.getState().syncStatus === 'offline') return
  useKpiStore.getState().setSyncStatus('error', message)
}

export function syncInsert(table: TableName, rows: object | object[]): void {
  void supabase
    .from(table)
    .insert(rows as never)
    .then(({ error }) => {
      if (error) reportFailure('insert ke', table, error)
    })
}

export function syncUpdate(table: TableName, id: string, patch: object): void {
  void supabase
    .from(table)
    .update(patch as never)
    .eq('id', id)
    .then(({ error }) => {
      if (error) reportFailure('update', table, error)
    })
}

export function syncDelete(table: TableName, id: string): void {
  void supabase
    .from(table)
    .delete()
    .eq('id', id)
    .then(({ error }) => {
      if (error) reportFailure('delete', table, error)
    })
}

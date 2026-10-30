import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { seedData, type SeedData } from '@/data/seed'
import type { SignupRequest } from '@/data/types'
import type { SyncQueueItem } from '@/lib/supabaseSync'

/**
 * - `online`  : data berhasil dibaca dari Supabase, tulisan ikut tersimpan ke sana.
 * - `offline` : Supabase tidak bisa dihubungi saat memuat; aplikasi jalan dari
 *               salinan localStorage (atau seed kalau ini kunjungan pertama).
 * - `error`   : sempat online, tapi ada operasi tulis yang gagal terkirim.
 */
export type SyncStatus = 'online' | 'offline' | 'error'

export interface KpiProState extends SeedData {
  hydrated: boolean
  syncStatus: SyncStatus
  syncMessage: string | null
  /** Operasi tulis yang gagal terkirim ke Supabase, menunggu dicoba ulang. */
  syncQueue: SyncQueueItem[]
  /** Antrean Sign Up (hanya terisi untuk Admin, tidak di-persist). */
  signupRequests: SignupRequest[]
  hydrate: (data: SeedData) => void
  markHydrated: () => void
  setSyncStatus: (status: SyncStatus, message?: string | null) => void
  enqueueSyncOp: (item: SyncQueueItem) => void
  dequeueSyncOp: (id: string) => void
  resetToSeed: () => void
}

/**
 * Supabase adalah sumber data utama (lihat data/bootstrap.ts), tapi store ini
 * TETAP di-persist ke localStorage sesuai spec §2. Salinan lokal itu yang
 * membuat aplikasi tetap berguna saat Supabase belum disiapkan atau sedang
 * tidak bisa dihubungi — tanpa itu, setiap reload mengembalikan semuanya ke
 * seed dan seluruh pekerjaan user hilang.
 *
 * Hanya delapan koleksi data yang di-persist; `hydrated` dan status sinkron
 * sengaja dibiarkan efemeral supaya setiap kali aplikasi dibuka, proses muat
 * dari Supabase dijalankan ulang dari nol.
 */
export const useKpiStore = create<KpiProState>()(
  persist(
    (set) => ({
      ...seedData(),
      hydrated: false,
      syncStatus: 'online',
      syncMessage: null,
      syncQueue: [],
      signupRequests: [],
      hydrate: (data) => set({ ...data, hydrated: true }),
      markHydrated: () => set({ hydrated: true }),
      setSyncStatus: (syncStatus, syncMessage = null) => set({ syncStatus, syncMessage }),
      enqueueSyncOp: (item) => set((s) => ({ syncQueue: [...s.syncQueue, item] })),
      dequeueSyncOp: (id) => set((s) => ({ syncQueue: s.syncQueue.filter((i) => i.id !== id) })),
      // Antrean sinkron lama merujuk ke baris yang sudah tidak ada lagi
      // setelah reset, jadi dibuang bersamaan.
      resetToSeed: () => set({ ...seedData(), syncQueue: [] }),
    }),
    {
      name: 'kpi-pro-store',
      version: 1,
      partialize: (state): SeedData & { syncQueue: SyncQueueItem[] } => ({
        employees: state.employees,
        projects: state.projects,
        phases: state.phases,
        manHours: state.manHours,
        contributions: state.contributions,
        criteria: state.criteria,
        assessments: state.assessments,
        auditLog: state.auditLog,
        assignments: state.assignments,
        // Antrean gagal-kirim wajib ikut persist: kalau tidak, menutup tab
        // sebelum sempat retry membuat perubahan itu hilang tanpa jejak.
        syncQueue: state.syncQueue,
      }),
    },
  ),
)

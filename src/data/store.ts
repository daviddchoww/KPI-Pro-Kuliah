import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { seedData, type SeedData } from '@/data/seed'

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
  hydrate: (data: SeedData) => void
  markHydrated: () => void
  setSyncStatus: (status: SyncStatus, message?: string | null) => void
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
      hydrate: (data) => set({ ...data, hydrated: true }),
      markHydrated: () => set({ hydrated: true }),
      setSyncStatus: (syncStatus, syncMessage = null) => set({ syncStatus, syncMessage }),
      resetToSeed: () => set(seedData()),
    }),
    {
      name: 'kpi-pro-store',
      version: 1,
      partialize: (state): SeedData => ({
        employees: state.employees,
        projects: state.projects,
        phases: state.phases,
        expenses: state.expenses,
        contributions: state.contributions,
        criteria: state.criteria,
        assessments: state.assessments,
        auditLog: state.auditLog,
      }),
    },
  ),
)

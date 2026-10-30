import type { Session } from '@supabase/supabase-js'
import { create } from 'zustand'
import { resetLoadCache } from '@/data/bootstrap'
import { useKpiStore } from '@/data/store'
import type { Employee, Role } from '@/data/types'
import { supabase } from '@/lib/supabaseClient'

interface AuthState {
  session: Session | null
  /** Sudah selesai cek sesi awal (getSession) sekali saat app dibuka? */
  authChecked: boolean
  setSession: (session: Session | null) => void
}

export const useAuthStore = create<AuthState>()((set) => ({
  session: null,
  authChecked: false,
  setSession: (session) => set({ session, authChecked: true }),
}))

// Dijalankan sekali saat modul ini pertama diimpor (pola sama seperti
// `loadPromise` di data/bootstrap.ts) — mendaftarkan listener sesi Supabase
// supaya seluruh app (termasuk lib/audit.ts di luar React) selalu tahu siapa
// yang sedang login lewat useAuthStore.getState().
supabase.auth.getSession().then(({ data }) => {
  useAuthStore.getState().setSession(data.session)
})
supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT') {
    // Sesi berikutnya wajib fetch ulang dari Supabase (role bisa saja sudah diubah Admin).
    resetLoadCache()
    useKpiStore.setState({ hydrated: false })
  }
  useAuthStore.getState().setSession(session)
})

/** Baris `Employee` milik akun yang sedang login (dicocokkan lewat auth_user_id). */
export function useCurrentEmployee(): Employee | null {
  const userId = useAuthStore((s) => s.session?.user.id)
  return useKpiStore((s) =>
    userId ? (s.employees.find((e) => e.authUserId === userId) ?? null) : null,
  )
}

export interface Permissions {
  role: Role | null
  /** Admin: akses penuh + kewenangan sensitif (ubah role/email, hapus karyawan & penilaian). */
  isAdmin: boolean
  /** Admin atau HR/PM: boleh membuat/mengubah/menghapus data (selain area khusus Admin). */
  isEditor: boolean
  /** Karyawan: view-only. */
  isKaryawan: boolean
  /** Supervisor/QC: bukan editor; mengonfirmasi laporan harian (migrations/0017). */
  isSupervisor: boolean
  /** Boleh dipilih jadi penanggung jawab laporan harian: Admin, HR/PM, Supervisor. */
  isReviewer: boolean
}

export function usePermissions(): Permissions {
  const role = useCurrentEmployee()?.role ?? null
  return {
    role,
    isAdmin: role === 'admin',
    isEditor: role === 'admin' || role === 'manager',
    isKaryawan: role === 'employee',
    isSupervisor: role === 'supervisor',
    isReviewer: role === 'admin' || role === 'manager' || role === 'supervisor',
  }
}

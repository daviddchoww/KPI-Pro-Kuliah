import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { loadInitialData } from '@/data/bootstrap'
import { useKpiStore } from '@/data/store'
import { retryPendingSync } from '@/lib/supabaseSync'
import { CriteriaPage } from '@/features/criteria/CriteriaPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { EmployeeDetailPage } from '@/features/employees/EmployeeDetailPage'
import { EmployeeListPage } from '@/features/employees/EmployeeListPage'
import { KpiDetailPage } from '@/features/kpi/KpiDetailPage'
import { KpiFormPage } from '@/features/kpi/KpiFormPage'
import { KpiListPage } from '@/features/kpi/KpiListPage'
import { NotFoundPage } from '@/features/not-found/NotFoundPage'
import { ProjectDetailPage } from '@/features/projects/ProjectDetailPage'
import { ProjectListPage } from '@/features/projects/ProjectListPage'
import { RankingPage } from '@/features/ranking/RankingPage'

function App() {
  const hydrated = useKpiStore((s) => s.hydrated)

  useEffect(() => {
    const store = useKpiStore.getState()
    const {
      employees, projects, phases, expenses,
      contributions, criteria, assessments, auditLog,
    } = store

    void loadInitialData({
      employees, projects, phases, expenses,
      contributions, criteria, assessments, auditLog,
    }).then((result) => {
      const { hydrate, markHydrated, setSyncStatus, syncQueue } = useKpiStore.getState()
      // Ada perubahan dari sesi sebelumnya yang belum sempat terkirim: JANGAN
      // ditimpa snapshot remote (yang belum memuat perubahan itu). Pertahankan
      // salinan lokal dan coba kirim dulu antreannya di bawah.
      const hasPending = syncQueue.length > 0
      if (result.data && !hasPending) hydrate(result.data)
      else markHydrated()
      setSyncStatus(result.status, result.message)

      if (result.status === 'online' && hasPending) {
        void retryPendingSync()
      }
    })
  }, [])

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Memuat data...
      </div>
    )
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/projects" element={<ProjectListPage />} />
        <Route path="/projects/:id" element={<ProjectDetailPage />} />
        <Route path="/karyawan" element={<EmployeeListPage />} />
        <Route path="/karyawan/:id" element={<EmployeeDetailPage />} />
        <Route path="/kpi" element={<KpiListPage />} />
        <Route path="/kpi/new" element={<KpiFormPage />} />
        <Route path="/kpi/:id" element={<KpiDetailPage />} />
        <Route path="/ranking" element={<RankingPage />} />
        <Route path="/kriteria" element={<CriteriaPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default App

import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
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

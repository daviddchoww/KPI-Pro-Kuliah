import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { RequireAuth } from '@/components/layout/RequireAuth'
import { RequireEditor } from '@/components/layout/RequireEditor'
import { CriteriaPage } from '@/features/criteria/CriteriaPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { SignUpPage } from '@/features/auth/SignUpPage'
import { EmployeeDetailPage } from '@/features/employees/EmployeeDetailPage'
import { EmployeeListPage } from '@/features/employees/EmployeeListPage'
import { KpiDetailPage } from '@/features/kpi/KpiDetailPage'
import { KpiFormPage } from '@/features/kpi/KpiFormPage'
import { KpiListPage } from '@/features/kpi/KpiListPage'
import { NotFoundPage } from '@/features/not-found/NotFoundPage'
import { ProjectDetailPage } from '@/features/projects/ProjectDetailPage'
import { ProfilePage } from '@/features/profile/ProfilePage'
import { ProjectListPage } from '@/features/projects/ProjectListPage'
import { RankingPage } from '@/features/ranking/RankingPage'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignUpPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/profil" element={<ProfilePage />} />
          <Route element={<RequireEditor />}>
            <Route path="/projects" element={<ProjectListPage />} />
            <Route path="/projects/:id" element={<ProjectDetailPage />} />
            <Route path="/karyawan" element={<EmployeeListPage />} />
            <Route path="/karyawan/:id" element={<EmployeeDetailPage />} />
            <Route path="/kpi" element={<KpiListPage />} />
            <Route path="/kpi/new" element={<KpiFormPage />} />
            <Route path="/kpi/:id" element={<KpiDetailPage />} />
            <Route path="/ranking" element={<RankingPage />} />
            <Route path="/kriteria" element={<CriteriaPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default App

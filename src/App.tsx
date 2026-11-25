import { lazy, Suspense, type ComponentType } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { RequireAuth } from '@/components/layout/RequireAuth'
import { RequireEditor } from '@/components/layout/RequireEditor'
import { RequireReviewer } from '@/components/layout/RequireReviewer'
import { Skeleton } from '@/components/ui/skeleton'
import { LoginPage } from '@/features/auth/LoginPage'
import { SignUpPage } from '@/features/auth/SignUpPage'

/**
 * Halaman di dalam app dimuat per-route (code splitting) supaya bundle awal
 * cukup berisi login + layout. Modul halaman memakai named export.
 */
function page<K extends string>(loader: () => Promise<Record<K, ComponentType>>, name: K) {
  return lazy(() => loader().then((module) => ({ default: module[name] })))
}

const DashboardPage = page(() => import('@/features/dashboard/DashboardPage'), 'DashboardPage')
const ProfilePage = page(() => import('@/features/profile/ProfilePage'), 'ProfilePage')
const MyDailyReportsPage = page(() => import('@/features/daily-reports/MyDailyReportsPage'), 'MyDailyReportsPage')
const ReviewReportsPage = page(() => import('@/features/daily-reports/ReviewReportsPage'), 'ReviewReportsPage')
const ProjectListPage = page(() => import('@/features/projects/ProjectListPage'), 'ProjectListPage')
const ProjectDetailPage = page(() => import('@/features/projects/ProjectDetailPage'), 'ProjectDetailPage')
const EmployeeListPage = page(() => import('@/features/employees/EmployeeListPage'), 'EmployeeListPage')
const EmployeeDetailPage = page(() => import('@/features/employees/EmployeeDetailPage'), 'EmployeeDetailPage')
const KpiListPage = page(() => import('@/features/kpi/KpiListPage'), 'KpiListPage')
const KpiFormPage = page(() => import('@/features/kpi/KpiFormPage'), 'KpiFormPage')
const KpiDetailPage = page(() => import('@/features/kpi/KpiDetailPage'), 'KpiDetailPage')
const RankingPage = page(() => import('@/features/ranking/RankingPage'), 'RankingPage')
const CriteriaPage = page(() => import('@/features/criteria/CriteriaPage'), 'CriteriaPage')
const NotFoundPage = page(() => import('@/features/not-found/NotFoundPage'), 'NotFoundPage')

function PageSkeleton() {
  return (
    <div role="status" aria-label="Memuat halaman">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="mt-3 h-8 w-64 max-w-full" />
      <Skeleton className="mt-2 h-4 w-80 max-w-full" />
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="mt-4 h-72 rounded-2xl" />
    </div>
  )
}

function SuspenseOutlet() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Outlet />
    </Suspense>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignUpPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route element={<SuspenseOutlet />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/profil" element={<ProfilePage />} />
            <Route path="/laporan-harian" element={<MyDailyReportsPage />} />
            <Route element={<RequireReviewer />}>
              <Route path="/konfirmasi-laporan" element={<ReviewReportsPage />} />
            </Route>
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
      </Route>
    </Routes>
  )
}

export default App

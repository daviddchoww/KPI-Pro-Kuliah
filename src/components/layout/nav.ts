import {
  BarChart3,
  ClipboardCheck,
  ClipboardList,
  FolderKanban,
  LayoutGrid,
  Star,
  Trophy,
  UserCircle,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { APP_NAME } from '@/constants/brand'
import type { Permissions } from '@/data/authStore'

/**
 * Siapa yang melihat menu (route-nya juga dijaga, datanya dijaga RLS):
 * - editor   : Admin & HR/PM (RequireEditor)
 * - reviewer : Admin, HR/PM, Supervisor (RequireReviewer)
 * - assessed : yang punya dashboard KPI (semua kecuali Supervisor)
 */
export type NavAccess = 'all' | 'editor' | 'reviewer' | 'assessed'
export type NavGroup = 'Utama' | 'Kelola' | 'Akun'

export interface NavItem {
  label: string
  /** Label pendek untuk bottom nav mobile. */
  short: string
  to: string
  icon: LucideIcon
  access: NavAccess
  group: NavGroup
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', short: 'Beranda', to: '/dashboard', icon: LayoutGrid, access: 'assessed', group: 'Utama' },
  { label: 'Laporan Harian', short: 'Laporan', to: '/laporan-harian', icon: ClipboardList, access: 'all', group: 'Utama' },
  { label: 'Konfirmasi Laporan', short: 'Konfirmasi', to: '/konfirmasi-laporan', icon: ClipboardCheck, access: 'reviewer', group: 'Utama' },
  { label: 'Projects', short: 'Project', to: '/projects', icon: FolderKanban, access: 'editor', group: 'Kelola' },
  { label: 'Karyawan', short: 'Karyawan', to: '/karyawan', icon: Users, access: 'editor', group: 'Kelola' },
  { label: 'KPI Karyawan', short: 'KPI', to: '/kpi', icon: BarChart3, access: 'editor', group: 'Kelola' },
  { label: 'Ranking', short: 'Ranking', to: '/ranking', icon: Trophy, access: 'editor', group: 'Kelola' },
  { label: 'Kriteria KPI', short: 'Kriteria', to: '/kriteria', icon: Star, access: 'editor', group: 'Kelola' },
  { label: 'Profil Saya', short: 'Profil', to: '/profil', icon: UserCircle, access: 'all', group: 'Akun' },
]

export function canSee(item: NavItem, perms: Permissions): boolean {
  if (item.access === 'editor') return perms.isEditor
  if (item.access === 'reviewer') return perms.isReviewer
  if (item.access === 'assessed') return !perms.isSupervisor
  return true
}

export function visibleNav(perms: Permissions): NavItem[] {
  return NAV_ITEMS.filter((item) => canSee(item, perms))
}

/** Prioritas tautan di bottom nav (maks. 4; slot ke-5 = tombol "Menu"). */
const BOTTOM_PRIORITY = [
  '/dashboard',
  '/projects',
  '/kpi',
  '/ranking',
  '/laporan-harian',
  '/konfirmasi-laporan',
  '/profil',
]

export function bottomNavFor(perms: Permissions): NavItem[] {
  const visible = visibleNav(perms)
  return BOTTOM_PRIORITY.map((to) => visible.find((item) => item.to === to))
    .filter((item): item is NavItem => Boolean(item))
    .slice(0, 4)
    .sort((a, b) => visible.indexOf(a) - visible.indexOf(b))
}

export function pageTitleFor(pathname: string): string {
  const match = NAV_ITEMS.find(
    (item) => pathname === item.to || pathname.startsWith(`${item.to}/`),
  )
  return match?.label ?? APP_NAME
}

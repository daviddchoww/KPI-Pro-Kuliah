import { describe, expect, it } from 'vitest'
import type { Permissions } from '@/data/authStore'
import { bottomNavFor, pageTitleFor, visibleNav } from './nav'

function perms(role: Permissions['role']): Permissions {
  return {
    role,
    isAdmin: role === 'admin',
    isEditor: role === 'admin' || role === 'manager',
    isKaryawan: role === 'employee',
    isSupervisor: role === 'supervisor',
    isReviewer: role === 'admin' || role === 'manager' || role === 'supervisor',
  }
}

const paths = (items: { to: string }[]) => items.map((item) => item.to)

describe('visibleNav', () => {
  it('Karyawan: Dashboard, Laporan Harian, Profil', () => {
    expect(paths(visibleNav(perms('employee')))).toEqual(['/dashboard', '/laporan-harian', '/profil'])
  })

  it('Supervisor: tanpa Dashboard, dengan Konfirmasi', () => {
    expect(paths(visibleNav(perms('supervisor')))).toEqual([
      '/laporan-harian',
      '/konfirmasi-laporan',
      '/profil',
    ])
  })

  it('Admin & HR/PM melihat semua 9 menu', () => {
    expect(visibleNav(perms('admin'))).toHaveLength(9)
    expect(visibleNav(perms('manager'))).toHaveLength(9)
  })
})

describe('bottomNavFor', () => {
  it('maksimal 4 tautan (slot ke-5 = tombol Menu)', () => {
    expect(bottomNavFor(perms('admin')).length).toBeLessThanOrEqual(4)
    expect(paths(bottomNavFor(perms('admin')))).toEqual(['/dashboard', '/projects', '/kpi', '/ranking'])
  })

  it('Karyawan mendapat semua menunya', () => {
    expect(paths(bottomNavFor(perms('employee')))).toEqual(['/dashboard', '/laporan-harian', '/profil'])
  })
})

describe('pageTitleFor', () => {
  it('mencocokkan route bersarang ke menu induk', () => {
    expect(pageTitleFor('/projects/abc')).toBe('Projects')
    expect(pageTitleFor('/kpi/new')).toBe('KPI Karyawan')
    expect(pageTitleFor('/tidak-ada')).toBe('KPI Promax')
  })
})

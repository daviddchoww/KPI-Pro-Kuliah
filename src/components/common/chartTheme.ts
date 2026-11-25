import type { CSSProperties } from 'react'

/** Gaya Recharts yang mengikuti token tema (terang/gelap ikut otomatis). */
export const chartTooltipStyle: CSSProperties = {
  background: 'var(--popover)',
  border: '1px solid var(--border)',
  borderRadius: 12,
  boxShadow: 'var(--elev-2)',
  color: 'var(--popover-foreground)',
  fontSize: 12,
  padding: '8px 12px',
}

export const chartTooltipLabelStyle: CSSProperties = {
  color: 'var(--muted-foreground)',
  fontWeight: 600,
  marginBottom: 2,
}

export const chartTooltipItemStyle: CSSProperties = {
  color: 'var(--foreground)',
  fontWeight: 700,
}

export const chartAxisTick = { fontSize: 12, fill: 'var(--muted-foreground)' }

export const chartGridStroke = 'var(--chart-grid)'

/** Sapaan sesuai jam lokal. */
export function greeting(date = new Date()): string {
  const hour = date.getHours()
  if (hour < 11) return 'Selamat pagi'
  if (hour < 15) return 'Selamat siang'
  if (hour < 19) return 'Selamat sore'
  return 'Selamat malam'
}

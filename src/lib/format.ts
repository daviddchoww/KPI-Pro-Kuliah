import { format, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';

export function formatRupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '-';
  return format(parseISO(value), 'dd/MM/yyyy', { locale: id });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '-';
  return format(parseISO(value), 'dd/MM/yyyy HH:mm', { locale: id });
}

export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

// Skor selalu disimpan presisi penuh (lihat lib/scoring.ts), dibulatkan 1 desimal hanya untuk tampilan.
export function formatScore(value: number): string {
  return (Math.round(value * 10) / 10).toFixed(1);
}

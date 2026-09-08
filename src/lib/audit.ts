import { CURRENT_USER_EMAIL } from '@/constants/currentUser';
import { auditLogToRow } from '@/data/supabaseMappers';
import type { AuditLog } from '@/data/types';
import { syncInsert } from '@/lib/supabaseSync';

type Entitas = AuditLog['entitas'];

function toSnakeCase(key: string): string {
  return key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

function stringify(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  if (Array.isArray(value)) return value.length > 0 ? value.join(', ') : '-';
  return String(value);
}

function createEntry(
  entitas: Entitas,
  entitasId: string,
  fieldDiubah: string,
  nilaiLama: string | null,
  nilaiBaru: string | null,
): AuditLog {
  return {
    id: crypto.randomUUID(),
    entitas,
    entitasId,
    userEmail: CURRENT_USER_EMAIL,
    waktu: new Date().toISOString(),
    fieldDiubah,
    nilaiLama,
    nilaiBaru,
  };
}

/**
 * Diff otomatis per-field antara `before` dan `after`, menghasilkan satu
 * AuditLog per field yang berubah. Repository cukup memanggil fungsi ini
 * sekali setiap update.
 */
export function logChange<T extends object>(
  entitas: Entitas,
  entitasId: string,
  before: T,
  after: T,
): AuditLog[] {
  const entries: AuditLog[] = [];
  const beforeRecord = before as Record<string, unknown>;
  const afterRecord = after as Record<string, unknown>;
  const keys = new Set([...Object.keys(beforeRecord), ...Object.keys(afterRecord)]);

  for (const key of keys) {
    if (key === 'id') continue;
    const oldStr = stringify(beforeRecord[key]);
    const newStr = stringify(afterRecord[key]);
    if (oldStr === newStr) continue;
    entries.push(createEntry(entitas, entitasId, toSnakeCase(key), oldStr, newStr));
  }

  return entries;
}

export function logCreate(entitas: Entitas, entitasId: string, label: string): AuditLog {
  return createEntry(entitas, entitasId, label, null, null);
}

export function logDelete(entitas: Entitas, entitasId: string, label: string): AuditLog {
  return createEntry(entitas, entitasId, label, null, null);
}

/** Kirim entri audit log ke Supabase di belakang layar (fire-and-forget). */
export function syncAuditLog(entries: AuditLog[]): void {
  if (entries.length === 0) return;
  syncInsert('audit_log', entries.map(auditLogToRow));
}

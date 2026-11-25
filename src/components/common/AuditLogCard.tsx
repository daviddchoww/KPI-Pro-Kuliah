import { History } from 'lucide-react';
import { DataCard } from '@/components/common/DataCard';
import { usePermissions } from '@/data/authStore';
import type { AuditLog } from '@/data/types';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';

interface AuditLogCardProps {
  auditLog: AuditLog[];
  className?: string;
}

export function AuditLogCard({ auditLog, className }: AuditLogCardProps) {
  const { isEditor } = usePermissions();
  // Riwayat hanya bisa dibaca Admin & HR/PM (RLS audit_log_read, migrations/0013).
  if (!isEditor) return null;
  return (
    <DataCard title="Riwayat Perubahan" className={cn('max-h-80 overflow-y-auto', className)}>
      {auditLog.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <History className="size-4" aria-hidden="true" />
          Belum ada riwayat perubahan.
        </p>
      ) : (
        <ol className="relative space-y-4 border-l border-border pl-5">
          {auditLog.map((log) => (
            <li key={log.id} className="relative text-sm">
              <span
                aria-hidden="true"
                className="absolute -left-[25px] top-1.5 size-2.5 rounded-full border-2 border-card bg-primary"
              />
              <p className="font-medium text-foreground">
                {log.fieldDiubah}
                {(log.nilaiLama !== null || log.nilaiBaru !== null) && (
                  <span className="font-normal text-muted-foreground">
                    : {log.nilaiLama ?? '-'} → {log.nilaiBaru ?? '-'}
                  </span>
                )}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {log.userEmail ? `${log.userEmail} · ` : ''}
                {formatDateTime(log.waktu)}
              </p>
            </li>
          ))}
        </ol>
      )}
    </DataCard>
  );
}

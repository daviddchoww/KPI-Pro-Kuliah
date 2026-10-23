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
    <DataCard title="Riwayat Perubahan" className={cn('max-h-72 overflow-y-auto', className)}>
      {auditLog.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada riwayat perubahan.</p>
      ) : (
        <div className="space-y-3">
          {auditLog.map((log) => (
            <div key={log.id} className="text-sm">
              <p className="text-foreground">
                {log.fieldDiubah}
                {(log.nilaiLama !== null || log.nilaiBaru !== null) && (
                  <span className="text-muted-foreground">
                    : {log.nilaiLama ?? '-'} → {log.nilaiBaru ?? '-'}
                  </span>
                )}
              </p>
              <p className="text-xs text-muted-foreground">
                {log.userEmail ? `${log.userEmail} · ` : ''}
                {formatDateTime(log.waktu)}
              </p>
            </div>
          ))}
        </div>
      )}
    </DataCard>
  );
}

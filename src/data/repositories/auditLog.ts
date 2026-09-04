import { useShallow } from 'zustand/react/shallow';
import { useKpiStore } from '@/data/store';
import type { AuditLog } from '@/data/types';

export function useAuditLogByEntity(
  entitas: AuditLog['entitas'],
  entitasId: string | undefined,
): AuditLog[] {
  return useKpiStore(
    useShallow((s) =>
      entitasId
        ? s.auditLog
            .filter((log) => log.entitas === entitas && log.entitasId === entitasId)
            .sort((a, b) => b.waktu.localeCompare(a.waktu))
        : [],
    ),
  );
}

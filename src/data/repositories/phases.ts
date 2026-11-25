import { useEffect, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { syncDelete, syncInsert, syncUpdate } from '@/lib/supabaseSync';
import { useKpiStore } from '@/data/store';
import { phaseToRow } from '@/data/supabaseMappers';
import type { ProjectPhase } from '@/data/types';
import { computePhaseProgress, computeProjectScore } from '@/lib/scoring';
import { supabase } from '@/lib/supabaseClient';

// Riwayat perubahan dicatat trigger database (migrations/0013), bukan di sini.

export function usePhasesByProject(projectId: string | undefined): ProjectPhase[] {
  return useKpiStore(
    useShallow((s) => (projectId ? s.phases.filter((p) => p.projectId === projectId) : [])),
  );
}

/** Kolom yang dihitung database (0019): tidak pernah diisi/diubah dari app. */
type PhaseScoreFields = 'nilai' | 'jumlahLaporanDinilai'

export function createPhase(
  projectId: string,
  input: Omit<ProjectPhase, 'id' | 'projectId' | PhaseScoreFields>,
): ProjectPhase {
  const phase: ProjectPhase = { ...input, nilai: null, jumlahLaporanDinilai: 0, id: crypto.randomUUID(), projectId };
  useKpiStore.setState((s) => ({ phases: [...s.phases, phase] }));
  void syncInsert('project_phases', phaseToRow(phase));
  return phase;
}

export function updatePhase(id: string, patch: Partial<Omit<ProjectPhase, 'id' | 'projectId' | PhaseScoreFields>>): void {
  const before = useKpiStore.getState().phases.find((p) => p.id === id);
  if (!before) return;
  const after: ProjectPhase = { ...before, ...patch };

  useKpiStore.setState((s) => ({
    phases: s.phases.map((p) => (p.id === id ? after : p)),
  }));
  void syncUpdate('project_phases', id, phaseToRow(after));
}

export function deletePhase(id: string): void {
  useKpiStore.setState((s) => ({ phases: s.phases.filter((p) => p.id !== id) }));
  void syncDelete('project_phases', id);
}

export interface ProjectMetrics {
  /** Rata-rata biasa nilai tahapan yang sudah bernilai; null = belum dinilai. */
  nilai: number | null
  /** Completion Rate otomatis = progress tahapan tertimbang bobot. */
  completion: number
  tahapanDinilai: number
  totalTahapan: number
  laporanDinilai: number
}

export function metricsFor(phases: ProjectPhase[]): ProjectMetrics {
  return {
    nilai: computeProjectScore(phases),
    completion: Math.round(computePhaseProgress(phases)),
    tahapanDinilai: phases.filter((p) => typeof p.nilai === 'number').length,
    totalTahapan: phases.length,
    laporanDinilai: phases.reduce((total, p) => total + (p.jumlahLaporanDinilai ?? 0), 0),
  }
}

export function useProjectMetrics(projectId: string | undefined): ProjectMetrics {
  const phases = usePhasesByProject(projectId)
  return useMemo(() => metricsFor(phases), [phases])
}

/** Metrik semua project sekaligus (daftar project, dashboard, detail karyawan). */
export function useAllProjectMetrics(): Map<string, ProjectMetrics> {
  const phases = useKpiStore((s) => s.phases)
  return useMemo(() => {
    const byProject = new Map<string, ProjectPhase[]>()
    for (const phase of phases) {
      const list = byProject.get(phase.projectId) ?? []
      list.push(phase)
      byProject.set(phase.projectId, list)
    }
    const result = new Map<string, ProjectMetrics>()
    for (const [projectId, list] of byProject) result.set(projectId, metricsFor(list))
    return result
  }, [phases])
}

const EMPTY_METRICS: ProjectMetrics = metricsFor([])
export function metricsOrEmpty(map: Map<string, ProjectMetrics>, projectId: string): ProjectMetrics {
  return map.get(projectId) ?? EMPTY_METRICS
}

/**
 * Nilai tahapan berubah di database setiap kali PJ mengonfirmasi laporan
 * (trigger 0019), jadi salinan store bisa basi. Ambil ulang kolom nilai saja
 * (tidak menimpa edit tahapan lain yang mungkin sedang menunggu sinkron).
 * Hanya Admin & HR/PM yang bisa membaca tahapan (RLS 0016).
 */
export function useRefreshPhaseScores(enabled = true): void {
  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    void supabase
      .from('project_phases')
      .select('id, nilai, jumlah_laporan_dinilai')
      .then(({ data, error }) => {
        if (cancelled || error || !data) return
        const fresh = new Map(
          (data as { id: string; nilai: number | string | null; jumlah_laporan_dinilai: number }[]).map((row) => [
            row.id,
            {
              nilai: row.nilai === null ? null : Number(row.nilai),
              jumlahLaporanDinilai: Number(row.jumlah_laporan_dinilai ?? 0),
            },
          ]),
        )
        useKpiStore.setState((s) => ({
          phases: s.phases.map((p) => {
            const score = fresh.get(p.id)
            return score ? { ...p, ...score } : p
          }),
        }))
      })
    return () => {
      cancelled = true
    }
  }, [enabled])
}

import { useEffect, useState } from 'react'
import type { CriteriaType } from '@/data/types'
import { supabase } from '@/lib/supabaseClient'

export interface CriteriaInfo {
  nama: string
  tipe: CriteriaType
  aktif: boolean
  urutan: number
}

export interface MyKpiLookup {
  criteriaById: Map<string, CriteriaInfo>
  assessorById: Map<string, string>
}

const EMPTY: MyKpiLookup = { criteriaById: new Map(), assessorById: new Map() }

/**
 * Karyawan tidak bisa membaca tabel kpi_criteria maupun baris employees
 * orang lain (RLS, migrations/0016). Nama kriteria & nama penilai untuk
 * penilaian miliknya sendiri diambil dari dua RPC yang hanya mengembalikan
 * data yang memang muncul di penilaian pemanggil.
 */
export function useMyKpiLookup(enabled: boolean): MyKpiLookup {
  const [lookup, setLookup] = useState<MyKpiLookup>(EMPTY)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    void Promise.all([
      supabase.rpc('get_my_assessment_criteria'),
      supabase.rpc('get_my_assessors'),
    ]).then(([criteria, assessors]) => {
      if (cancelled) return
      if (criteria.error) console.error('[supabase] Gagal memuat kriteria:', criteria.error.message)
      if (assessors.error) console.error('[supabase] Gagal memuat penilai:', assessors.error.message)
      setLookup({
        criteriaById: new Map(
          ((criteria.data ?? []) as ({ id: string } & CriteriaInfo)[]).map((c) => [
            c.id,
            { nama: c.nama, tipe: c.tipe, aktif: c.aktif, urutan: c.urutan },
          ]),
        ),
        assessorById: new Map(
          ((assessors.data ?? []) as { id: string; nama: string }[]).map((a) => [a.id, a.nama]),
        ),
      })
    })
    return () => {
      cancelled = true
    }
  }, [enabled])

  return lookup
}

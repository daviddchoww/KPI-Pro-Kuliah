import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { seedData, type SeedData } from '@/data/seed';

export interface KpiProState extends SeedData {
  resetToSeed: () => void;
}

export const useKpiStore = create<KpiProState>()(
  persist(
    (set) => ({
      ...seedData(),
      resetToSeed: () => set(seedData()),
    }),
    { name: 'kpi-pro-storage' },
  ),
);

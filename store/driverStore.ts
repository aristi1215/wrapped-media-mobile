import { create } from 'zustand';
import type { Driver } from '@/types/database';

interface DriverState {
  driver: Driver | null;
  setDriver: (driver: Driver | null) => void;
  updateDriver: (update: Partial<Driver>) => void;
}

export const useDriverStore = create<DriverState>((set) => ({
  driver: null,
  setDriver: (driver) => set({ driver }),
  updateDriver: (update) =>
    set((state) => ({
      driver: state.driver ? { ...state.driver, ...update } : null,
    })),
}));

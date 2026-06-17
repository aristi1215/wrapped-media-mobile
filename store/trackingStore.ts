import { create } from 'zustand';
import type { GpsSession } from '@/types/database';

interface TrackingState {
  isTracking: boolean;
  currentSession: GpsSession | null;
  elapsedSeconds: number;
  distanceKm: number;
  currentLat: number | null;
  currentLng: number | null;
  pendingPointsCount: number;
  startTracking: (session: GpsSession) => void;
  stopTracking: () => void;
  updatePosition: (lat: number, lng: number) => void;
  incrementDistance: (km: number) => void;
  tick: () => void;
  setPendingCount: (n: number) => void;
}

export const useTrackingStore = create<TrackingState>((set) => ({
  isTracking: false,
  currentSession: null,
  elapsedSeconds: 0,
  distanceKm: 0,
  currentLat: null,
  currentLng: null,
  pendingPointsCount: 0,

  startTracking: (session) =>
    set({
      isTracking: true,
      currentSession: session,
      elapsedSeconds: 0,
      distanceKm: 0,
      currentLat: null,
      currentLng: null,
    }),

  stopTracking: () =>
    set({
      isTracking: false,
      currentSession: null,
      elapsedSeconds: 0,
      distanceKm: 0,
      currentLat: null,
      currentLng: null,
    }),

  updatePosition: (lat, lng) => set({ currentLat: lat, currentLng: lng }),

  incrementDistance: (km) =>
    set((state) => ({ distanceKm: state.distanceKm + km })),

  tick: () => set((state) => ({ elapsedSeconds: state.elapsedSeconds + 1 })),

  setPendingCount: (n) => set({ pendingPointsCount: n }),
}));

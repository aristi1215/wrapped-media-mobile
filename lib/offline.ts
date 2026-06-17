import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GpsPoint } from '@/types/database';

const PENDING_POINTS_KEY = 'wrapped_pending_gps_points';
const MAX_BUFFERED_POINTS = 5000;

export async function bufferGpsPoints(points: Omit<GpsPoint, 'id'>[]): Promise<void> {
  try {
    const existing = await getPendingPoints();
    const combined = [...existing, ...points];
    const trimmed = combined.slice(-MAX_BUFFERED_POINTS);
    await AsyncStorage.setItem(PENDING_POINTS_KEY, JSON.stringify(trimmed));
  } catch (error) {
    console.error('[Offline] Failed to buffer GPS points:', error);
  }
}

export async function getPendingPoints(): Promise<Omit<GpsPoint, 'id'>[]> {
  try {
    const raw = await AsyncStorage.getItem(PENDING_POINTS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Omit<GpsPoint, 'id'>[];
  } catch {
    return [];
  }
}

export async function clearPendingPoints(): Promise<void> {
  try {
    await AsyncStorage.removeItem(PENDING_POINTS_KEY);
  } catch (error) {
    console.error('[Offline] Failed to clear GPS points:', error);
  }
}

export async function getPendingPointsCount(): Promise<number> {
  const points = await getPendingPoints();
  return points.length;
}

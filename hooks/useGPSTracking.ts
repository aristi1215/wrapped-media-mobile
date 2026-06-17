import { useEffect, useRef, useCallback } from 'react';
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';
import { supabase } from '@/lib/supabase';
import { bufferGpsPoints, getPendingPoints, clearPendingPoints } from '@/lib/offline';
import { haversineKm } from '@/lib/utils';
import { useTrackingStore } from '@/store/trackingStore';
import type { GpsPoint } from '@/types/database';

const GPS_INTERVAL_MS = 30_000;

export function useGPSTracking() {
  const {
    isTracking,
    currentSession,
    currentLat,
    currentLng,
    tick,
    updatePosition,
    incrementDistance,
    setPendingCount,
  } = useTrackingStore();

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const gpsTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevPositionRef = useRef<{ lat: number; lng: number } | null>(null);

  const flushPendingPoints = useCallback(async () => {
    const net = await NetInfo.fetch();
    if (!net.isConnected) return;
    const pending = await getPendingPoints();
    if (pending.length === 0) return;
    const { error } = await supabase.from('gps_points').insert(pending);
    if (!error) {
      await clearPendingPoints();
      setPendingCount(0);
    }
  }, [setPendingCount]);

  const captureGpsPoint = useCallback(async () => {
    if (!currentSession) return;
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude: lat, longitude: lng, speed, accuracy } = location.coords;

      updatePosition(lat, lng);

      if (prevPositionRef.current) {
        const km = haversineKm(
          prevPositionRef.current.lat,
          prevPositionRef.current.lng,
          lat,
          lng,
        );
        if (km > 0.01) {
          incrementDistance(km);
        }
      }
      prevPositionRef.current = { lat, lng };

      const point: Omit<GpsPoint, 'id'> = {
        session_id: currentSession.id,
        driver_id: currentSession.driver_id,
        lat,
        lng,
        speed_kmh: Math.max(0, (speed ?? 0) * 3.6),
        accuracy_m: accuracy ?? 0,
        recorded_at: new Date().toISOString(),
      };

      const net = await NetInfo.fetch();
      if (net.isConnected) {
        await flushPendingPoints();
        const { error } = await supabase.from('gps_points').insert(point);
        if (error) {
          await bufferGpsPoints([point]);
        }
      } else {
        await bufferGpsPoints([point]);
        const count = (await getPendingPoints()).length;
        setPendingCount(count);
      }
    } catch (err) {
      console.error('[GPS] Capture error:', err);
    }
  }, [currentSession, updatePosition, incrementDistance, flushPendingPoints, setPendingCount]);

  useEffect(() => {
    if (!isTracking || !currentSession) {
      if (timerRef.current) clearInterval(timerRef.current);
      if (gpsTimerRef.current) clearInterval(gpsTimerRef.current);
      return;
    }

    timerRef.current = setInterval(tick, 1000);

    captureGpsPoint();
    gpsTimerRef.current = setInterval(captureGpsPoint, GPS_INTERVAL_MS);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (gpsTimerRef.current) clearInterval(gpsTimerRef.current);
    };
  }, [isTracking, currentSession, tick, captureGpsPoint]);

  return { flushPendingPoints };
}

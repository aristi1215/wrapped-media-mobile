import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  ScrollView,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from 'react-native-maps';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '@/lib/supabase';
import { useDriverStore } from '@/store/driverStore';
import { useTrackingStore } from '@/store/trackingStore';
import { useGPSTracking } from '@/hooks/useGPSTracking';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SessionSummaryCard } from '@/components/SessionSummaryCard';
import { Colors, Spacing, Typography, Radius } from '@/constants/theme';
import { formatDuration, formatDistance, formatImpressions } from '@/lib/utils';
import type { GpsSession } from '@/types/database';

const { width } = Dimensions.get('window');
const IMPRESSIONS_PER_KM = parseInt(
  process.env.EXPO_PUBLIC_IMPRESSIONS_PER_KM || '1000',
  10,
);

type RoutePoint = { latitude: number; longitude: number };

export default function TrackingScreen() {
  const { driver } = useDriverStore();
  const {
    isTracking,
    currentSession,
    elapsedSeconds,
    distanceKm,
    currentLat,
    currentLng,
    startTracking,
    stopTracking,
  } = useTrackingStore();
  const { flushPendingPoints } = useGPSTracking();

  const [starting, setStarting] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [lastSession, setLastSession] = useState<GpsSession | null>(null);
  const [routeCoords, setRouteCoords] = useState<RoutePoint[]>([]);
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    if (currentLat !== null && currentLng !== null) {
      setRouteCoords((prev) => [...prev, { latitude: currentLat, longitude: currentLng }]);
      mapRef.current?.animateToRegion(
        {
          latitude: currentLat,
          longitude: currentLng,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        },
        300,
      );
    }
  }, [currentLat, currentLng]);

  async function requestLocationPermissions(): Promise<boolean> {
    const { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
    if (fgStatus !== 'granted') {
      Alert.alert(
        'Location Required',
        'Wrapped Media needs location access to track your driving sessions. Please enable it in Settings.',
      );
      return false;
    }
    const { status: bgStatus } = await Location.requestBackgroundPermissionsAsync();
    if (bgStatus !== 'granted') {
      Alert.alert(
        'Background Location',
        'For the best tracking accuracy, please allow location access "Always" in Settings. Your session will still work with foreground-only access.',
      );
    }
    return true;
  }

  async function handleStartSession() {
    if (!driver) return;
    const hasPermission = await requestLocationPermissions();
    if (!hasPermission) return;

    setStarting(true);
    setRouteCoords([]);
    try {
      const activeCampaign = await supabase
        .from('driver_campaigns')
        .select('campaign_id')
        .eq('driver_id', driver.id)
        .in('status', ['assigned', 'wrapped'])
        .limit(1)
        .maybeSingle();

      const { data: session, error } = await supabase
        .from('gps_sessions')
        .insert({
          driver_id: driver.id,
          campaign_id: activeCampaign.data?.campaign_id ?? null,
          started_at: new Date().toISOString(),
          ended_at: null,
          total_km: 0,
          total_points: 0,
          estimated_impressions: 0,
        })
        .select()
        .single();

      if (error) throw error;
      startTracking(session);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to start session';
      Alert.alert('Error', msg);
    } finally {
      setStarting(false);
    }
  }

  async function handleStopSession() {
    if (!currentSession) return;
    setStopping(true);
    try {
      await flushPendingPoints();
      const estimatedImpressions = Math.round(distanceKm * IMPRESSIONS_PER_KM);
      const { data: updated } = await supabase
        .from('gps_sessions')
        .update({
          ended_at: new Date().toISOString(),
          total_km: parseFloat(distanceKm.toFixed(3)),
          total_points: routeCoords.length,
          estimated_impressions: estimatedImpressions,
        })
        .eq('id', currentSession.id)
        .select()
        .single();

      setLastSession(
        updated ?? {
          ...currentSession,
          ended_at: new Date().toISOString(),
          total_km: distanceKm,
          total_points: routeCoords.length,
          estimated_impressions: estimatedImpressions,
        },
      );
      stopTracking();
      setRouteCoords([]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to stop session';
      Alert.alert('Error', msg);
    } finally {
      setStopping(false);
    }
  }

  const estimatedImpressions = Math.round(distanceKm * IMPRESSIONS_PER_KM);

  if (!isTracking && lastSession) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.summaryScroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.summaryHeader}>
            <View style={styles.doneIconWrapper}>
              <Ionicons name="checkmark-circle" size={40} color={Colors.success} />
            </View>
            <Text style={styles.summaryTitle}>Session Saved</Text>
          </View>
          <SessionSummaryCard
            totalKm={lastSession.total_km}
            durationSeconds={elapsedSeconds}
            estimatedImpressions={lastSession.estimated_impressions}
          />
          <Button
            onPress={() => setLastSession(null)}
            variant="secondary"
            style={{ marginTop: Spacing.lg }}
          >
            Start New Session
          </Button>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        userInterfaceStyle="dark"
        showsUserLocation
        showsMyLocationButton={false}
        initialRegion={{
          latitude: currentLat ?? 51.0447,
          longitude: currentLng ?? -114.0719,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        customMapStyle={darkMapStyle}
      >
        {routeCoords.length > 1 && (
          <Polyline
            coordinates={routeCoords}
            strokeColor={Colors.primary}
            strokeWidth={3}
          />
        )}
        {currentLat !== null && currentLng !== null && (
          <Marker coordinate={{ latitude: currentLat, longitude: currentLng }}>
            <View style={styles.markerOuter}>
              <View style={styles.markerInner} />
            </View>
          </Marker>
        )}
      </MapView>

      <LinearGradient
        colors={['transparent', `${Colors.bg}CC`, Colors.bg]}
        style={styles.mapOverlay}
        pointerEvents="none"
      />

      <SafeAreaView style={styles.overlay} edges={['top']}>
        <View style={styles.topBar}>
          <Text style={styles.screenTitle}>Live Tracking</Text>
          {isTracking && (
            <Badge label="● LIVE" variant="error" />
          )}
        </View>
      </SafeAreaView>

      <View style={styles.panel}>
        {isTracking ? (
          <View style={styles.statsGrid}>
            <StatBox
              icon="time-outline"
              label="Duration"
              value={formatDuration(elapsedSeconds)}
              color={Colors.primary}
            />
            <StatBox
              icon="speedometer-outline"
              label="Distance"
              value={formatDistance(distanceKm)}
              color={Colors.info}
            />
            <StatBox
              icon="eye-outline"
              label="Impressions"
              value={formatImpressions(estimatedImpressions)}
              color={Colors.success}
            />
          </View>
        ) : (
          <View style={styles.idleInfo}>
            <Ionicons name="navigate-outline" size={32} color={Colors.textMuted} />
            <Text style={styles.idleTitle}>Ready to Track</Text>
            <Text style={styles.idleSubtitle}>
              Tap Start to begin logging your driving session.
              GPS is polled every 30 seconds — your session data will be uploaded automatically.
            </Text>
          </View>
        )}

        {isTracking ? (
          <Button
            onPress={handleStopSession}
            variant="destructive"
            size="lg"
            loading={stopping}
          >
            Stop Session
          </Button>
        ) : (
          <Button
            onPress={handleStartSession}
            size="lg"
            loading={starting}
          >
            Start Session
          </Button>
        )}
      </View>
    </View>
  );
}

function StatBox({
  icon,
  label,
  value,
  color,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View style={styles.statBox}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  map: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '60%',
  },
  mapOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: '55%',
    top: '15%',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  screenTitle: {
    fontSize: Typography.xl,
    fontWeight: '700',
    color: Colors.text,
  },
  panel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.bg,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceBorder,
    paddingHorizontal: Spacing.lg,
    paddingBottom: 90,
    paddingTop: Spacing.lg,
    gap: Spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: Spacing.sm,
  },
  statBox: {
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  statValue: {
    fontSize: Typography.xl,
    fontWeight: '700',
    color: Colors.text,
  },
  statLabel: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
  },
  idleInfo: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  idleTitle: {
    fontSize: Typography.xl,
    fontWeight: '700',
    color: Colors.text,
  },
  idleSubtitle: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  markerOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: `${Colors.primary}40`,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  markerInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  summaryScroll: {
    padding: Spacing.lg,
    paddingBottom: Spacing['3xl'],
  },
  summaryHeader: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  doneIconWrapper: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.successBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: `${Colors.success}30`,
  },
  summaryTitle: {
    fontSize: Typography['2xl'],
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.5,
  },
});

const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#1d2c4d' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8ec3b9' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1a3646' }] },
  { featureType: 'administrative.country', elementType: 'geometry.stroke', stylers: [{ color: '#4b6878' }] },
  { featureType: 'landscape.man_made', elementType: 'geometry.stroke', stylers: [{ color: '#334e87' }] },
  { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#023e58' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#283d6a' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#6f9ba5' }] },
  { featureType: 'poi', elementType: 'labels.text.stroke', stylers: [{ color: '#1d2c4d' }] },
  { featureType: 'poi.park', elementType: 'geometry.fill', stylers: [{ color: '#023e58' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#304a7d' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#98a5be' }] },
  { featureType: 'road', elementType: 'labels.text.stroke', stylers: [{ color: '#1d2c4d' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#2c6675' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#255763' }] },
  { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#b0d5ce' }] },
  { featureType: 'road.highway', elementType: 'labels.text.stroke', stylers: [{ color: '#023747' }] },
  { featureType: 'transit', elementType: 'labels.text.fill', stylers: [{ color: '#98a5be' }] },
  { featureType: 'transit', elementType: 'labels.text.stroke', stylers: [{ color: '#1d2c4d' }] },
  { featureType: 'transit.line', elementType: 'geometry.fill', stylers: [{ color: '#283d6a' }] },
  { featureType: 'transit.station', elementType: 'geometry', stylers: [{ color: '#3a4762' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0e1626' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#4e6d70' }] },
];

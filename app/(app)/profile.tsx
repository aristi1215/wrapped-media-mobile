import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { useDriverStore } from '@/store/driverStore';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Colors, Spacing, Typography, Radius } from '@/constants/theme';
import { wrapTypeLabel, platformLabel, driverStatusLabel, formatCurrency } from '@/lib/utils';
import type { GpsSession } from '@/types/database';

type DriverStatusType = 'pending' | 'approved' | 'rejected' | 'suspended';

const STATUS_BADGE_MAP: Record<DriverStatusType, { variant: 'warning' | 'success' | 'error' | 'neutral'; label: string }> = {
  pending: { variant: 'warning', label: 'Under Review' },
  approved: { variant: 'success', label: 'Active Driver' },
  rejected: { variant: 'error', label: 'Not Approved' },
  suspended: { variant: 'neutral', label: 'Suspended' },
};

export default function ProfileScreen() {
  const { signOut } = useAuthStore();
  const { driver } = useDriverStore();
  const [sessions, setSessions] = useState<GpsSession[]>([]);
  const [totalKm, setTotalKm] = useState(0);
  const [totalImpressions, setTotalImpressions] = useState(0);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    if (!driver) return;
    supabase
      .from('gps_sessions')
      .select('*')
      .eq('driver_id', driver.id)
      .not('ended_at', 'is', null)
      .order('started_at', { ascending: false })
      .limit(10)
      .then(({ data }) => {
        if (data) {
          setSessions(data);
          setTotalKm(data.reduce((sum, s) => sum + (s.total_km || 0), 0));
          setTotalImpressions(data.reduce((sum, s) => sum + (s.estimated_impressions || 0), 0));
        }
        setLoadingStats(false);
      });
  }, [driver]);

  function confirmSignOut() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  }

  if (!driver) return null;

  const statusInfo = STATUS_BADGE_MAP[driver.status as DriverStatusType] || STATUS_BADGE_MAP.pending;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
          <Badge label={statusInfo.label} variant={statusInfo.variant} dot />
        </View>

        <View style={styles.driverCard}>
          <View style={styles.avatarWrapper}>
            {driver.vehicle_photo_url ? (
              <Image source={{ uri: driver.vehicle_photo_url }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarInitials}>
                  {driver.full_name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)}
                </Text>
              </View>
            )}
          </View>
          <View style={styles.driverInfo}>
            <Text style={styles.driverName}>{driver.full_name}</Text>
            <View style={styles.driverDetailRow}>
              <Ionicons name="location-outline" size={13} color={Colors.textMuted} />
              <Text style={styles.driverDetail}>{driver.city}</Text>
            </View>
            <View style={styles.driverDetailRow}>
              <Ionicons name="mail-outline" size={13} color={Colors.textMuted} />
              <Text style={styles.driverDetail} numberOfLines={1}>{driver.email}</Text>
            </View>
          </View>
        </View>

        <View style={styles.statsRow}>
          <StatChip
            icon="speedometer-outline"
            label="Total KM"
            value={`${totalKm.toFixed(0)} km`}
            color={Colors.primary}
          />
          <StatChip
            icon="eye-outline"
            label="Impressions"
            value={totalImpressions >= 1000 ? `${(totalImpressions / 1000).toFixed(0)}K` : String(totalImpressions)}
            color={Colors.success}
          />
          <StatChip
            icon="calendar-outline"
            label="Sessions"
            value={String(sessions.length)}
            color={Colors.info}
          />
        </View>

        <Text style={styles.sectionTitle}>Vehicle</Text>
        <Card>
          <View style={styles.infoGrid}>
            <InfoRow label="Make & Model" value={`${driver.vehicle_make} ${driver.vehicle_model}`} />
            <InfoRow label="Year" value={String(driver.vehicle_year)} />
            <InfoRow label="Color" value={driver.vehicle_color} />
            <InfoRow label="Avg. Daily Hours" value={`${driver.avg_daily_hours}h`} />
          </View>
        </Card>

        <Text style={styles.sectionTitle}>Platforms</Text>
        <Card>
          <View style={styles.platformsRow}>
            {driver.gig_platforms.map((p) => (
              <View key={p} style={styles.platformChip}>
                <Text style={styles.platformLabel}>{platformLabel(p)}</Text>
              </View>
            ))}
          </View>
        </Card>

        {sessions.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Recent Sessions</Text>
            {sessions.slice(0, 5).map((session) => (
              <SessionRow key={session.id} session={session} />
            ))}
          </>
        )}

        <View style={styles.dangerZone}>
          <Button onPress={confirmSignOut} variant="ghost">
            <Text style={{ color: Colors.error }}>Sign Out</Text>
          </Button>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function StatChip({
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
    <View style={styles.statChip}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={styles.statChipValue}>{value}</Text>
      <Text style={styles.statChipLabel}>{label}</Text>
    </View>
  );
}

function SessionRow({ session }: { session: GpsSession }) {
  const date = new Date(session.started_at);
  const dateStr = date.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });

  return (
    <View style={styles.sessionRow}>
      <View style={styles.sessionLeft}>
        <View style={styles.sessionIconWrapper}>
          <Ionicons name="navigate-outline" size={14} color={Colors.primary} />
        </View>
        <View>
          <Text style={styles.sessionDate}>{dateStr}</Text>
          <Text style={styles.sessionTime}>
            {date.toLocaleTimeString('en-CA', { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>
      <View style={styles.sessionRight}>
        <Text style={styles.sessionKm}>{session.total_km.toFixed(1)} km</Text>
        <Text style={styles.sessionImpr}>
          {session.estimated_impressions >= 1000
            ? `${(session.estimated_impressions / 1000).toFixed(0)}K`
            : session.estimated_impressions}{' '}
          impr
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing['3xl'],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  title: {
    fontSize: Typography['2xl'],
    fontWeight: '700',
    color: Colors.text,
  },
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    gap: Spacing.md,
  },
  avatarWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: `${Colors.primary}40`,
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: `${Colors.primary}20`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: Typography.xl,
    fontWeight: '700',
    color: Colors.primary,
  },
  driverInfo: {
    flex: 1,
    gap: 4,
  },
  driverName: {
    fontSize: Typography.lg,
    fontWeight: '700',
    color: Colors.text,
  },
  driverDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  driverDetail: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  statChip: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  statChipValue: {
    fontSize: Typography.base,
    fontWeight: '700',
    color: Colors.text,
  },
  statChipLabel: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
  },
  sectionTitle: {
    fontSize: Typography.sm,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
    marginTop: Spacing.lg,
  },
  infoGrid: {
    gap: Spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
  },
  infoValue: {
    fontSize: Typography.sm,
    color: Colors.text,
    fontWeight: '500',
  },
  platformsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  platformChip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.full,
    backgroundColor: `${Colors.primary}15`,
    borderWidth: 1,
    borderColor: `${Colors.primary}30`,
  },
  platformLabel: {
    fontSize: Typography.sm,
    color: Colors.primary,
    fontWeight: '500',
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  sessionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  sessionIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: `${Colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionDate: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.text,
  },
  sessionTime: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
  },
  sessionRight: {
    alignItems: 'flex-end',
  },
  sessionKm: {
    fontSize: Typography.sm,
    fontWeight: '700',
    color: Colors.text,
  },
  sessionImpr: {
    fontSize: Typography.xs,
    color: Colors.success,
  },
  dangerZone: {
    marginTop: Spacing.xl,
    paddingTop: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceBorder,
  },
});

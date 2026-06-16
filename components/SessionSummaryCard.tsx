import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { formatDistance, formatDuration, formatImpressions } from '@/lib/utils';

interface SessionSummaryCardProps {
  totalKm: number;
  durationSeconds: number;
  estimatedImpressions: number;
}

export function SessionSummaryCard({
  totalKm,
  durationSeconds,
  estimatedImpressions,
}: SessionSummaryCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Session Complete</Text>
      <View style={styles.grid}>
        <StatItem icon="speedometer-outline" label="Distance" value={formatDistance(totalKm)} color={Colors.primary} />
        <StatItem icon="time-outline" label="Duration" value={formatDuration(durationSeconds)} color={Colors.info} />
        <StatItem icon="eye-outline" label="Est. Impressions" value={formatImpressions(estimatedImpressions)} color={Colors.success} />
      </View>
    </View>
  );
}

function StatItem({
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
    <View style={styles.statItem}>
      <View style={[styles.iconWrapper, { backgroundColor: `${color}20` }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing.lg,
  },
  title: {
    fontSize: Typography.lg,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  iconWrapper: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  statValue: {
    fontSize: Typography.xl,
    fontWeight: '700',
    color: Colors.text,
  },
  statLabel: {
    fontSize: Typography.xs,
    color: Colors.textSecondary,
  },
});

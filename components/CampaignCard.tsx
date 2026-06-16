import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { Campaign, DriverCampaign } from '@/types/database';
import { Colors, Radius, Typography, Spacing } from '@/constants/theme';
import { formatCurrency, wrapTypeLabel } from '@/lib/utils';
import { format } from 'date-fns';

interface CampaignCardProps {
  campaign: Campaign;
  driverCampaign?: DriverCampaign | null;
  onAccept?: () => void;
  onDecline?: () => void;
  onStartTracking?: () => void;
  isAccepting?: boolean;
}

export function CampaignCard({
  campaign,
  driverCampaign,
  onAccept,
  onDecline,
  onStartTracking,
  isAccepting = false,
}: CampaignCardProps) {
  const isActive = driverCampaign?.status === 'wrapped' || driverCampaign?.status === 'assigned';
  const endDate = new Date(campaign.end_date);
  const startDate = new Date(campaign.start_date);
  const durationWeeks = Math.ceil(
    (endDate.getTime() - startDate.getTime()) / (7 * 24 * 60 * 60 * 1000),
  );

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.brandBadge}>
            <Text style={styles.brandInitial}>{campaign.brand_name.charAt(0)}</Text>
          </View>
          <View style={styles.brandInfo}>
            <Text style={styles.brandName}>{campaign.brand_name}</Text>
            <Text style={styles.campaignName}>{campaign.name}</Text>
          </View>
        </View>
        <View style={styles.badges}>
          <Badge
            label={wrapTypeLabel(campaign.wrap_type)}
            variant={campaign.wrap_type === 'full' ? 'primary' : 'neutral'}
          />
          {isActive && <Badge label="Active" variant="success" dot />}
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Ionicons name="cash-outline" size={16} color={Colors.success} />
          <Text style={styles.statValue}>{formatCurrency(campaign.driver_pay_monthly)}</Text>
          <Text style={styles.statLabel}>/month</Text>
        </View>
        <View style={styles.statSeparator} />
        <View style={styles.stat}>
          <Ionicons name="calendar-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.statValue}>{durationWeeks}w</Text>
          <Text style={styles.statLabel}>duration</Text>
        </View>
        <View style={styles.statSeparator} />
        <View style={styles.stat}>
          <Ionicons name="eye-outline" size={16} color={Colors.info} />
          <Text style={styles.statValue}>{(campaign.impressions_per_km / 1000).toFixed(1)}K</Text>
          <Text style={styles.statLabel}>impr/km</Text>
        </View>
      </View>

      {campaign.description && (
        <Text style={styles.description} numberOfLines={2}>
          {campaign.description}
        </Text>
      )}

      <View style={styles.dateRow}>
        <Ionicons name="time-outline" size={12} color={Colors.textMuted} />
        <Text style={styles.dateText}>
          {format(startDate, 'MMM d')} – {format(endDate, 'MMM d, yyyy')}
        </Text>
        <View style={styles.dot} />
        <Ionicons name="location-outline" size={12} color={Colors.textMuted} />
        <Text style={styles.dateText}>{campaign.cities.join(', ')}</Text>
      </View>

      {!driverCampaign && (
        <View style={styles.actions}>
          <Button
            onPress={() => onDecline?.()}
            variant="ghost"
            size="sm"
            fullWidth={false}
            style={styles.declineBtn}
          >
            Decline
          </Button>
          <View style={{ flex: 1 }}>
            <Button
              onPress={() => onAccept?.()}
              variant="primary"
              size="sm"
              loading={isAccepting}
            >
              Accept Campaign
            </Button>
          </View>
        </View>
      )}

      {isActive && onStartTracking && (
        <TouchableOpacity style={styles.trackingLink} onPress={onStartTracking}>
          <Ionicons name="navigate-outline" size={14} color={Colors.primary} />
          <Text style={styles.trackingLinkText}>Go to tracking</Text>
          <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: Spacing.sm,
  },
  brandBadge: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: `${Colors.primary}20`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  brandInitial: {
    fontSize: Typography.lg,
    fontWeight: '700',
    color: Colors.primary,
  },
  brandInfo: {
    flex: 1,
  },
  brandName: {
    fontSize: Typography.base,
    fontWeight: '700',
    color: Colors.text,
  },
  campaignName: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  badges: {
    flexDirection: 'row',
    gap: Spacing.xs,
    flexWrap: 'wrap',
    alignItems: 'flex-start',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.surfaceBorder,
    marginBottom: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: Spacing.md,
  },
  stat: {
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontSize: Typography.base,
    fontWeight: '700',
    color: Colors.text,
  },
  statLabel: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
  },
  statSeparator: {
    width: 1,
    backgroundColor: Colors.surfaceBorder,
  },
  description: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
    lineHeight: 20,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: Spacing.md,
  },
  dateText: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.surfaceBorder,
    marginHorizontal: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'center',
  },
  declineBtn: {
    paddingHorizontal: Spacing.md,
  },
  trackingLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceBorder,
  },
  trackingLinkText: {
    fontSize: Typography.sm,
    color: Colors.primary,
    flex: 1,
    fontWeight: '500',
  },
});

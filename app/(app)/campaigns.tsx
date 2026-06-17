import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { useDriverStore } from '@/store/driverStore';
import { CampaignCard } from '@/components/CampaignCard';
import { Spinner } from '@/components/ui/Spinner';
import { Badge } from '@/components/ui/Badge';
import type { Campaign, DriverCampaign } from '@/types/database';
import { Colors, Spacing, Typography, Radius } from '@/constants/theme';

export default function CampaignsScreen() {
  const { session } = useAuthStore();
  const { driver } = useDriverStore();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [myCampaigns, setMyCampaigns] = useState<DriverCampaign[]>([]);
  const [declinedIds, setDeclinedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'available' | 'active'>('available');

  const loadData = useCallback(async () => {
    if (!driver) return;
    try {
      const [campaignsRes, myRes] = await Promise.all([
        supabase
          .from('campaigns')
          .select('*')
          .eq('status', 'active')
          .contains('cities', [driver.city])
          .order('driver_pay_monthly', { ascending: false }),
        supabase
          .from('driver_campaigns')
          .select('*, campaign:campaigns(*)')
          .eq('driver_id', driver.id)
          .not('status', 'eq', 'removed')
          .returns<DriverCampaign[]>(),
      ]);
      if (campaignsRes.data) setCampaigns(campaignsRes.data);
      if (myRes.data) setMyCampaigns(myRes.data);
    } catch (err) {
      console.error('Failed to load campaigns:', err);
    }
  }, [driver]);

  useEffect(() => {
    loadData().finally(() => setLoading(false));
  }, [loadData]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const acceptedIds = new Set(myCampaigns.map((dc) => dc.campaign_id));

  const availableCampaigns = campaigns.filter(
    (c) => !acceptedIds.has(c.id) && !declinedIds.has(c.id),
  );

  const activeCampaigns = myCampaigns.filter(
    (dc) => dc.status === 'assigned' || dc.status === 'wrapped',
  );

  async function handleAccept(campaign: Campaign) {
    if (!driver) return;
    setAcceptingId(campaign.id);
    try {
      const { data, error } = await supabase
        .from('driver_campaigns')
        .insert({
          driver_id: driver.id,
          campaign_id: campaign.id,
          status: 'assigned',
        })
        .select('*, campaign:campaigns(*)')
        .returns<DriverCampaign>()
        .single();
      if (error) throw error;
      setMyCampaigns((prev) => [...prev, data]);
      Alert.alert(
        'Campaign Accepted! 🎉',
        `You've joined "${campaign.name}". A Wrapped Media coordinator will be in touch to schedule your wrap installation.`,
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to accept campaign';
      Alert.alert('Error', msg);
    } finally {
      setAcceptingId(null);
    }
  }

  function handleDecline(campaignId: string) {
    Alert.alert(
      'Decline Campaign',
      'Are you sure you want to decline this campaign? You can always accept it later if it\'s still available.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Decline',
          style: 'destructive',
          onPress: () => setDeclinedIds((prev) => new Set([...prev, campaignId])),
        },
      ],
    );
  }

  if (loading) return <Spinner fullScreen label="Loading campaigns..." />;

  const displayedCampaigns =
    filter === 'available' ? availableCampaigns : activeCampaigns.map((dc) => dc.campaign as Campaign);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>
            Hey {driver?.full_name?.split(' ')[0]} 👋
          </Text>
          <Text style={styles.city}>
            <Ionicons name="location-outline" size={13} color={Colors.primary} />{' '}
            {driver?.city}
          </Text>
        </View>
        <TouchableOpacity style={styles.notifBtn}>
          <Ionicons name="notifications-outline" size={22} color={Colors.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'available' && styles.filterTabActive]}
          onPress={() => setFilter('available')}
        >
          <Text style={[styles.filterTabText, filter === 'available' && styles.filterTabTextActive]}>
            Available
          </Text>
          {availableCampaigns.length > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{availableCampaigns.length}</Text>
            </View>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'active' && styles.filterTabActive]}
          onPress={() => setFilter('active')}
        >
          <Text style={[styles.filterTabText, filter === 'active' && styles.filterTabTextActive]}>
            My Campaigns
          </Text>
          {activeCampaigns.length > 0 && (
            <Badge label={String(activeCampaigns.length)} variant="success" />
          )}
        </TouchableOpacity>
      </View>

      <FlatList
        data={displayedCampaigns}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons
              name={filter === 'available' ? 'megaphone-outline' : 'car-outline'}
              size={48}
              color={Colors.textMuted}
            />
            <Text style={styles.emptyTitle}>
              {filter === 'available' ? 'No campaigns available' : 'No active campaigns'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {filter === 'available'
                ? `No open campaigns in ${driver?.city} right now — we'll notify you when something opens up.`
                : 'Accept available campaigns to start earning.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const driverCampaign = myCampaigns.find((dc) => dc.campaign_id === item.id) || null;
          return (
            <CampaignCard
              campaign={item}
              driverCampaign={driverCampaign}
              onAccept={() => handleAccept(item)}
              onDecline={() => handleDecline(item.id)}
              onStartTracking={() => router.push('/(app)/tracking')}
              isAccepting={acceptingId === item.id}
            />
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  greeting: {
    fontSize: Typography.xl,
    fontWeight: '700',
    color: Colors.text,
  },
  city: {
    fontSize: Typography.sm,
    color: Colors.primary,
    marginTop: 2,
  },
  notifBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: Spacing.sm,
  },
  filterTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    gap: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: Colors.surfaceElevated,
  },
  filterTabActive: {
    borderColor: Colors.primary,
    backgroundColor: `${Colors.primary}15`,
  },
  filterTabText: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  filterTabTextActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  filterBadge: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingHorizontal: 6,
    paddingVertical: 1,
    minWidth: 18,
    alignItems: 'center',
  },
  filterBadgeText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: Spacing['3xl'],
    gap: Spacing.sm,
  },
  emptyTitle: {
    fontSize: Typography.xl,
    fontWeight: '600',
    color: Colors.text,
    marginTop: Spacing.md,
  },
  emptySubtitle: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 280,
  },
});

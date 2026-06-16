import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Typography, Radius } from '@/constants/theme';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/store/authStore';
import { useDriverStore } from '@/store/driverStore';

export default function PendingScreen() {
  const { signOut } = useAuthStore();
  const { driver } = useDriverStore();

  return (
    <View style={styles.bg}>
      <LinearGradient
        colors={[`${Colors.warning}20`, Colors.bg]}
        locations={[0, 0.5]}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <View style={styles.iconWrapper}>
            <Ionicons name="time" size={48} color={Colors.warning} />
          </View>
          <Text style={styles.title}>Application Received!</Text>
          <Text style={styles.subtitle}>
            Hey {driver?.full_name?.split(' ')[0] || 'there'}, thank you for applying to join the Wrapped Media driver network.
          </Text>
          <View style={styles.card}>
            <View style={styles.checkRow}>
              <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
              <Text style={styles.checkText}>Profile submitted</Text>
            </View>
            <View style={styles.checkRow}>
              <Ionicons name="time-outline" size={20} color={Colors.warning} />
              <Text style={styles.checkText}>Vehicle review in progress</Text>
            </View>
            <View style={styles.checkRow}>
              <Ionicons name="ellipse-outline" size={20} color={Colors.textMuted} />
              <Text style={[styles.checkText, styles.checkTextMuted]}>Campaign matching</Text>
            </View>
            <View style={styles.checkRow}>
              <Ionicons name="ellipse-outline" size={20} color={Colors.textMuted} />
              <Text style={[styles.checkText, styles.checkTextMuted]}>Start earning</Text>
            </View>
          </View>
          <View style={styles.timelineNote}>
            <Ionicons name="mail-outline" size={16} color={Colors.primary} />
            <Text style={styles.timelineText}>
              We will review your vehicle and be in touch within{' '}
              <Text style={styles.timelineBold}>2 business days</Text>.
            </Text>
          </View>
        </View>
        <View style={styles.footer}>
          <Button onPress={signOut} variant="ghost">
            Sign Out
          </Button>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  container: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapper: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: `${Colors.warning}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xl,
    borderWidth: 1,
    borderColor: `${Colors.warning}30`,
  },
  title: {
    fontSize: Typography['3xl'],
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: Spacing.md,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: Typography.base,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: Spacing.xl,
  },
  card: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: Spacing.lg,
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  checkText: {
    fontSize: Typography.base,
    color: Colors.text,
    fontWeight: '500',
  },
  checkTextMuted: {
    color: Colors.textMuted,
  },
  timelineNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: `${Colors.primary}10`,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: `${Colors.primary}25`,
  },
  timelineText: {
    flex: 1,
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  timelineBold: {
    color: Colors.primary,
    fontWeight: '600',
  },
  footer: {
    paddingBottom: Spacing.xl,
  },
});

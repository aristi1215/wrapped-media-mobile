import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Radius, Typography, Spacing } from '@/constants/theme';

type BadgeVariant = 'success' | 'warning' | 'error' | 'info' | 'neutral' | 'primary';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  dot?: boolean;
}

export function Badge({ label, variant = 'neutral', dot = false }: BadgeProps) {
  return (
    <View style={[styles.badge, styles[variant]]}>
      {dot && <View style={[styles.dot, styles[`${variant}Dot`]]} />}
      <Text style={[styles.text, styles[`${variant}Text`]]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  text: {
    fontSize: Typography.xs,
    fontWeight: '600',
  },
  // Variants
  success: { backgroundColor: Colors.successBg },
  successText: { color: Colors.success },
  successDot: { backgroundColor: Colors.success },
  warning: { backgroundColor: Colors.warningBg },
  warningText: { color: Colors.warning },
  warningDot: { backgroundColor: Colors.warning },
  error: { backgroundColor: Colors.errorBg },
  errorText: { color: Colors.error },
  errorDot: { backgroundColor: Colors.error },
  info: { backgroundColor: Colors.infoBg },
  infoText: { color: Colors.info },
  infoDot: { backgroundColor: Colors.info },
  neutral: { backgroundColor: Colors.surfaceElevated },
  neutralText: { color: Colors.textSecondary },
  neutralDot: { backgroundColor: Colors.textSecondary },
  primary: { backgroundColor: `${Colors.primary}20` },
  primaryText: { color: Colors.primary },
  primaryDot: { backgroundColor: Colors.primary },
});

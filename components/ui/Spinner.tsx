import React from 'react';
import { ActivityIndicator, View, StyleSheet, Text } from 'react-native';
import { Colors, Typography } from '@/constants/theme';

interface SpinnerProps {
  size?: 'small' | 'large';
  color?: string;
  fullScreen?: boolean;
  label?: string;
}

export function Spinner({
  size = 'large',
  color = Colors.primary,
  fullScreen = false,
  label,
}: SpinnerProps) {
  if (fullScreen) {
    return (
      <View style={styles.fullScreen}>
        <ActivityIndicator size={size} color={color} />
        {label && <Text style={styles.label}>{label}</Text>}
      </View>
    );
  }
  return <ActivityIndicator size={size} color={color} />;
}

const styles = StyleSheet.create({
  fullScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg,
  },
  label: {
    marginTop: 12,
    fontSize: Typography.sm,
    color: Colors.textSecondary,
  },
});

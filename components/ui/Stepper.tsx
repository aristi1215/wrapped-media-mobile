import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius, Typography, Spacing } from '@/constants/theme';

interface StepperProps {
  label?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  containerStyle?: ViewStyle;
}

export function Stepper({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
  containerStyle,
}: StepperProps) {
  const canDecrement = value > min;
  const canIncrement = value < max;

  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.btn, !canDecrement && styles.btnDisabled]}
          onPress={() => canDecrement && onChange(value - step)}
          disabled={!canDecrement}
        >
          <Ionicons name="remove" size={20} color={canDecrement ? Colors.text : Colors.textMuted} />
        </TouchableOpacity>
        <View style={styles.valueWrapper}>
          <Text style={styles.value}>{value}</Text>
          {unit ? <Text style={styles.unit}>{unit}</Text> : null}
        </View>
        <TouchableOpacity
          style={[styles.btn, !canIncrement && styles.btnDisabled]}
          onPress={() => canIncrement && onChange(value + step)}
          disabled={!canIncrement}
        >
          <Ionicons name="add" size={20} color={canIncrement ? Colors.text : Colors.textMuted} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: Typography.sm,
    fontWeight: '500',
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    overflow: 'hidden',
  },
  btn: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceElevated,
  },
  btnDisabled: {
    opacity: 0.4,
  },
  valueWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 4,
  },
  value: {
    fontSize: Typography['2xl'],
    fontWeight: '700',
    color: Colors.primary,
  },
  unit: {
    fontSize: Typography.base,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
});

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

type BadgeVariant = 'income' | 'expense' | 'primary' | 'muted';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  color?: string;
}

export function Badge({ label, variant = 'muted', color }: BadgeProps) {
  const { colors, fontSize, fontWeight, radius, spacing } = useTheme();

  const bg =
    color ??
    (variant === 'income'
      ? colors.income + '22'
      : variant === 'expense'
      ? colors.expense + '22'
      : variant === 'primary'
      ? colors.primary + '22'
      : colors.border);

  const textColor =
    color ??
    (variant === 'income'
      ? colors.income
      : variant === 'expense'
      ? colors.expense
      : variant === 'primary'
      ? colors.primary
      : colors.textMuted);

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: bg,
          borderRadius: radius.full,
          paddingHorizontal: spacing[2],
          paddingVertical: 3,
        },
      ]}
    >
      <Text
        style={[
          styles.label,
          {
            fontSize: fontSize.xs,
            fontWeight: fontWeight.semibold,
            color: textColor,
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
  },
  label: {
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
});

import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, TouchableOpacityProps } from 'react-native';
import { useTheme } from '../theme';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

interface ButtonProps extends TouchableOpacityProps {
  label: string;
  variant?: Variant;
  loading?: boolean;
  color?: string;
}

export function Button({ label, variant = 'primary', loading = false, color, disabled, onPress, ...rest }: ButtonProps) {
  const { colors, fontSize, fontWeight, radius, spacing } = useTheme();

  const bgColor =
    color ??
    (variant === 'primary'
      ? colors.primary
      : variant === 'danger'
      ? colors.expense
      : variant === 'secondary'
      ? colors.cardBg
      : 'transparent');

  const textColor =
    variant === 'secondary' ? colors.text : variant === 'ghost' ? colors.primary : colors.white;

  const borderColor = variant === 'secondary' ? colors.border : undefined;

  return (
    <TouchableOpacity
      style={[
        styles.base,
        {
          backgroundColor: bgColor,
          borderRadius: radius.lg,
          paddingVertical: spacing[4],
          paddingHorizontal: spacing[5],
          borderWidth: variant === 'secondary' ? 1 : 0,
          borderColor,
          opacity: disabled || loading ? 0.6 : 1,
        },
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <Text
          style={[
            styles.label,
            {
              color: textColor,
              fontSize: fontSize['2xl'],
              fontWeight: fontWeight.bold,
            },
          ]}
        >
          {label}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  label: {
    letterSpacing: 0.2,
  },
});

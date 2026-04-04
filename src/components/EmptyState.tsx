import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../theme';

interface EmptyStateProps {
  icon?: string;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon = '📭', title, subtitle, actionLabel, onAction }: EmptyStateProps) {
  const { colors, fontSize, fontWeight, radius, spacing } = useTheme();

  return (
    <View style={[styles.container, { padding: spacing[8] }]}>
      <Text style={styles.icon}>{icon}</Text>
      <Text
        style={[
          styles.title,
          {
            fontSize: fontSize['4xl'],
            fontWeight: fontWeight.bold,
            color: colors.text,
            marginBottom: spacing[2],
          },
        ]}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text
          style={[
            styles.subtitle,
            {
              fontSize: fontSize.lg,
              color: colors.textMuted,
              marginBottom: spacing[6],
            },
          ]}
        >
          {subtitle}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <TouchableOpacity
          style={[
            styles.action,
            {
              backgroundColor: colors.primary,
              paddingHorizontal: 28,
              paddingVertical: spacing[4] - 2,
              borderRadius: radius.md,
            },
          ]}
          onPress={onAction}
          accessibilityRole="button"
        >
          <Text
            style={[
              styles.actionText,
              { color: colors.white, fontWeight: fontWeight.bold, fontSize: fontSize.xl },
            ]}
          >
            {actionLabel}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 56,
    marginBottom: 16,
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    lineHeight: 22,
  },
  action: {},
  actionText: {},
});

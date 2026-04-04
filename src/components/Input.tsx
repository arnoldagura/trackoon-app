import React from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { useTheme } from '../theme';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
}

export function Input({ label, error, style, ...rest }: InputProps) {
  const { colors, fontSize, fontWeight, radius, spacing } = useTheme();

  return (
    <View>
      {label ? (
        <Text
          style={[
            styles.label,
            {
              fontSize: fontSize.sm,
              fontWeight: fontWeight.semibold,
              color: colors.textMuted,
              marginBottom: spacing[2],
            },
          ]}
        >
          {label.toUpperCase()}
        </Text>
      ) : null}
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: colors.inputBg,
            borderColor: error ? colors.expense : colors.border,
            borderRadius: radius.md,
            paddingHorizontal: spacing[4] - 2,
            paddingVertical: spacing[3],
            fontSize: fontSize.xl,
            color: colors.text,
          },
          style,
        ]}
        placeholderTextColor={colors.textMuted}
        {...rest}
      />
      {error ? (
        <Text
          style={[
            styles.error,
            { fontSize: fontSize.sm, color: colors.expense, marginTop: spacing[1] },
          ]}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  input: {
    borderWidth: 1,
  },
  error: {},
});

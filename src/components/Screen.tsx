import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, ViewProps } from 'react-native';
import { useTheme } from '../theme';

interface ScreenProps extends ViewProps {
  scroll?: boolean;
  keyboardAvoiding?: boolean;
  contentPadding?: boolean;
}

export function Screen({ scroll, keyboardAvoiding, contentPadding = true, style, children, ...rest }: ScreenProps) {
  const { colors, spacing } = useTheme();

  const content = scroll ? (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.pageBg }}
      contentContainerStyle={contentPadding ? { padding: spacing[5], paddingBottom: spacing[8] } : undefined}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  ) : (
    <View
      style={[styles.flex, { backgroundColor: colors.pageBg }, style]}
      {...rest}
    >
      {children}
    </View>
  );

  if (keyboardAvoiding) {
    return (
      <KeyboardAvoidingView
        style={[styles.flex, { backgroundColor: colors.pageBg }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {content}
      </KeyboardAvoidingView>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});

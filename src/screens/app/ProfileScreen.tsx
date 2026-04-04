import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme';

interface SettingsRowProps {
  icon: string;
  label: string;
  onPress: () => void;
}

function SettingsRow({ icon, label, onPress }: SettingsRowProps) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      style={[styles.row, { backgroundColor: colors.cardBg, borderBottomColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityLabel={label}
    >
      <Text style={styles.rowIcon}>{icon}</Text>
      <Text style={[styles.rowLabel, { color: colors.text }]}>{label}</Text>
      <Text style={[styles.rowChevron, { color: colors.textMuted }]}>›</Text>
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const { user, signOut } = useAuthStore();
  const { colors } = useTheme();
  const navigation = useNavigation<any>();

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.pageBg }]} contentContainerStyle={styles.scroll}>
      {/* Avatar / account info */}
      <View style={styles.accountSection}>
        <View style={[styles.avatar, { backgroundColor: colors.primary + '22' }]}>
          <Text style={[styles.avatarText, { color: colors.primary }]}>
            {user?.email?.[0]?.toUpperCase() ?? '?'}
          </Text>
        </View>
        <Text style={[styles.email, { color: colors.text }]}>{user?.email}</Text>
      </View>

      {/* Settings section */}
      <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>Manage</Text>
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
        <SettingsRow
          icon="🏷️"
          label="Categories"
          onPress={() => navigation.navigate('Categories')}
        />
      </View>

      {/* Sign out */}
      <TouchableOpacity
        style={[styles.signOutButton, { borderColor: colors.expense + '44' }]}
        onPress={signOut}
        accessibilityLabel="Sign out"
      >
        <Text style={[styles.signOutText, { color: colors.expense }]}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingBottom: 40 },

  accountSection: {
    alignItems: 'center',
    paddingTop: 32,
    paddingBottom: 28,
    paddingHorizontal: 16,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: { fontSize: 28, fontWeight: '700' },
  email: { fontSize: 15, fontWeight: '500' },

  sectionHeader: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  card: {
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 24,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowIcon: { fontSize: 20, marginRight: 12 },
  rowLabel: { flex: 1, fontSize: 15 },
  rowChevron: { fontSize: 20 },

  signOutButton: {
    marginHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  signOutText: { fontSize: 15, fontWeight: '600' },
});

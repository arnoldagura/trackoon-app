import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore, AppearanceMode } from '../../store/settingsStore';
import { useTheme } from '../../theme';
import { database } from '../../database';

// ------- constants -------

const CURRENCIES = [
  { code: 'USD', label: 'US Dollar' },
  { code: 'EUR', label: 'Euro' },
  { code: 'GBP', label: 'British Pound' },
  { code: 'JPY', label: 'Japanese Yen' },
  { code: 'CAD', label: 'Canadian Dollar' },
  { code: 'AUD', label: 'Australian Dollar' },
  { code: 'CHF', label: 'Swiss Franc' },
  { code: 'CNY', label: 'Chinese Yuan' },
  { code: 'INR', label: 'Indian Rupee' },
  { code: 'BRL', label: 'Brazilian Real' },
  { code: 'MXN', label: 'Mexican Peso' },
  { code: 'SGD', label: 'Singapore Dollar' },
];

const APPEARANCE_OPTIONS: { value: AppearanceMode; label: string; icon: string }[] = [
  { value: 'system', label: 'System', icon: '⚙️' },
  { value: 'light', label: 'Light', icon: '☀️' },
  { value: 'dark', label: 'Dark', icon: '🌙' },
];

// ------- sub-components -------

interface SettingsRowProps {
  icon: string;
  label: string;
  value?: string;
  onPress: () => void;
  accessory?: React.ReactNode;
}

function SettingsRow({ icon, label, value, onPress, accessory }: SettingsRowProps) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityLabel={label}
    >
      <Text style={styles.rowIcon}>{icon}</Text>
      <Text style={[styles.rowLabel, { color: colors.text }]}>{label}</Text>
      {accessory ?? (
        <View style={styles.rowRight}>
          {value ? (
            <Text style={[styles.rowValue, { color: colors.textMuted }]}>{value}</Text>
          ) : null}
          <Text style={[styles.rowChevron, { color: colors.textMuted }]}>›</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

// ------- Currency modal -------

interface CurrencyModalProps {
  visible: boolean;
  selected: string;
  onSelect: (code: string) => void;
  onClose: () => void;
}

function CurrencyModal({ visible, selected, onSelect, onClose }: CurrencyModalProps) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalSheet, { backgroundColor: colors.cardBg }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <TouchableOpacity onPress={onClose}>
              <Text style={[styles.modalBtn, { color: colors.textMuted }]}>Cancel</Text>
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Currency</Text>
            <View style={styles.modalBtn} />
          </View>
          <FlatList
            data={CURRENCIES}
            keyExtractor={(c) => c.code}
            renderItem={({ item }) => {
              const sel = item.code === selected;
              return (
                <TouchableOpacity
                  style={[
                    styles.currencyRow,
                    { borderBottomColor: colors.border },
                    sel && { backgroundColor: colors.primary + '10' },
                  ]}
                  onPress={() => { onSelect(item.code); onClose(); }}
                  accessibilityLabel={`${item.code} — ${item.label}`}
                  accessibilityState={{ selected: sel }}
                >
                  <View style={styles.currencyLeft}>
                    <Text style={[styles.currencyCode, { color: sel ? colors.primary : colors.text }]}>
                      {item.code}
                    </Text>
                    <Text style={[styles.currencyLabel, { color: colors.textMuted }]}>{item.label}</Text>
                  </View>
                  {sel && <Text style={[styles.checkmark, { color: colors.primary }]}>✓</Text>}
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

// ------- screen -------

export default function ProfileScreen() {
  const { user, signOut } = useAuthStore();
  const { currency, appearance, setCurrency, setAppearance } = useSettingsStore();
  const { colors } = useTheme();
  const navigation = useNavigation<any>();

  const [showCurrencyModal, setShowCurrencyModal] = useState(false);

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This will permanently delete all your data and sign you out. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Account',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Are you absolutely sure?',
              'Type "DELETE" in your head and confirm.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Yes, Delete Everything',
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      await database.write(async () => {
                        await database.unsafeResetDatabase();
                      });
                    } catch {
                      // Best effort — still sign out
                    }
                    await signOut();
                  },
                },
              ]
            );
          },
        },
      ]
    );
  };

  const currentAppearance = APPEARANCE_OPTIONS.find((o) => o.value === appearance);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.pageBg }]}
      contentContainerStyle={styles.scroll}
    >
      {/* Avatar / account */}
      <View style={styles.accountSection}>
        <View style={[styles.avatar, { backgroundColor: colors.primary + '22' }]}>
          <Text style={[styles.avatarText, { color: colors.primary }]}>
            {user?.email?.[0]?.toUpperCase() ?? '?'}
          </Text>
        </View>
        <Text style={[styles.email, { color: colors.text }]}>{user?.email}</Text>
      </View>

      {/* Appearance */}
      <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>Preferences</Text>
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
        {/* Appearance toggle */}
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Text style={styles.rowIcon}>🎨</Text>
          <Text style={[styles.rowLabel, { color: colors.text }]}>Appearance</Text>
          <View style={[styles.segmented, { backgroundColor: colors.pageBg }]}>
            {APPEARANCE_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.segment,
                  appearance === opt.value && { backgroundColor: colors.primary },
                ]}
                onPress={() => setAppearance(opt.value)}
                accessibilityLabel={`Set appearance to ${opt.label}`}
                accessibilityState={{ selected: appearance === opt.value }}
              >
                <Text style={[
                  styles.segmentText,
                  { color: appearance === opt.value ? colors.white : colors.textMuted },
                ]}>
                  {opt.icon}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Currency */}
        <SettingsRow
          icon="💱"
          label="Currency"
          value={currency}
          onPress={() => setShowCurrencyModal(true)}
        />
      </View>

      {/* Manage */}
      <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>Manage</Text>
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
        <SettingsRow
          icon="🏷️"
          label="Categories"
          onPress={() => navigation.navigate('Categories')}
        />
      </View>

      {/* Account actions */}
      <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>Account</Text>
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.row, { borderBottomColor: colors.border }]}
          onPress={signOut}
          accessibilityLabel="Sign out"
        >
          <Text style={styles.rowIcon}>🚪</Text>
          <Text style={[styles.rowLabel, { color: colors.text }]}>Sign Out</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.row, { borderBottomWidth: 0 }]}
          onPress={handleDeleteAccount}
          accessibilityLabel="Delete account"
        >
          <Text style={styles.rowIcon}>🗑️</Text>
          <Text style={[styles.rowLabel, { color: colors.expense }]}>Delete Account</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// ------- styles -------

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
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowIcon: { fontSize: 18, marginRight: 12, width: 26 },
  rowLabel: { flex: 1, fontSize: 15 },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rowValue: { fontSize: 14 },
  rowChevron: { fontSize: 20 },

  // Appearance segmented control
  segmented: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 2,
    gap: 2,
  },
  segment: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  segmentText: { fontSize: 14 },

  // Currency modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '65%',
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 16, fontWeight: '700' },
  modalBtn: { fontSize: 14, fontWeight: '600', minWidth: 60, textAlign: 'center' },
  currencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  currencyLeft: { gap: 2 },
  currencyCode: { fontSize: 15, fontWeight: '600' },
  currencyLabel: { fontSize: 12 },
  checkmark: { fontSize: 16, fontWeight: '700' },
});

// Export modal component for external use
export { CurrencyModal };

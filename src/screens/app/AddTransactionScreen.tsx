import React, { useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { useTransactionStore } from '../../store/transactionStore';
import { TransactionType } from '../../types';
import { useTheme } from '../../theme';
import { Button } from '../../components';
import { captureError } from '../../lib/errorHandler';

// ── Categories ────────────────────────────────────────────────────────────────

const INCOME_CATEGORIES = [
  { id: 'salary', name: 'Salary', icon: '💼' },
  { id: 'freelance', name: 'Freelance', icon: '💻' },
  { id: 'investment', name: 'Investment', icon: '📈' },
  { id: 'gift', name: 'Gift', icon: '🎁' },
  { id: 'other_income', name: 'Other', icon: '➕' },
];

const EXPENSE_CATEGORIES = [
  { id: 'food', name: 'Food', icon: '🍔' },
  { id: 'transport', name: 'Transport', icon: '🚗' },
  { id: 'shopping', name: 'Shopping', icon: '🛍' },
  { id: 'housing', name: 'Housing', icon: '🏠' },
  { id: 'health', name: 'Health', icon: '💊' },
  { id: 'entertainment', name: 'Entertainment', icon: '🎬' },
  { id: 'other_expense', name: 'Other', icon: '➕' },
];

// ── Keypad layout ─────────────────────────────────────────────────────────────

const KEYPAD_ROWS = [
  ['7', '8', '9'],
  ['4', '5', '6'],
  ['1', '2', '3'],
  ['.', '0', '⌫'],
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDisplayDate(d: Date): string {
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function isToday(d: Date): boolean {
  const today = new Date();
  return toISODate(d) === toISODate(today);
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function AddTransactionScreen() {
  const [type, setType] = useState<TransactionType>('expense');
  const [amountStr, setAmountStr] = useState('0');
  const [category, setCategory] = useState('food');
  const [date, setDate] = useState(new Date());
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [successOpacity] = useState(() => new Animated.Value(0));

  const addTransaction = useTransactionStore((s) => s.addTransaction);
  const user = useAuthStore((s) => s.user);
  const { colors } = useTheme();

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const accentColor = type === 'income' ? colors.income : colors.expense;

  // ── Handlers ───────────────────────────────────────────────────────────────

  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    setCategory(newType === 'income' ? 'salary' : 'food');
  };

  const handleKeyPress = (key: string) => {
    if (key === '⌫') {
      setAmountStr((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
      return;
    }
    if (key === '.') {
      setAmountStr((prev) => (prev.includes('.') ? prev : prev + '.'));
      return;
    }
    setAmountStr((prev) => {
      if (prev === '0') return key;
      const dotIndex = prev.indexOf('.');
      if (dotIndex !== -1 && prev.length - dotIndex > 2) return prev;
      if (prev.length >= 10) return prev;
      return prev + key;
    });
  };

  const handleDateShift = (delta: number) => {
    const next = new Date(date);
    next.setDate(next.getDate() + delta);
    if (delta > 0 && next > new Date()) return; // no future dates
    setDate(next);
  };

  const handleSave = async () => {
    const amount = parseFloat(amountStr);
    if (!amount || amount <= 0) {
      setError('Enter a valid amount');
      return;
    }
    if (!user) {
      setError('Not signed in');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await addTransaction(
        user.id,
        type,
        amount,
        category,
        note.trim() || undefined,
        toISODate(date)
      );

      setSuccess(true);
      Animated.sequence([
        Animated.timing(successOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.delay(900),
        Animated.timing(successOpacity, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start(() => {
        setSuccess(false);
        setAmountStr('0');
        setNote('');
        setDate(new Date());
        setType('expense');
        setCategory('food');
      });
    } catch (e: unknown) {
      setError(captureError(e, { screen: 'AddTransaction', userId: user?.id }));
    } finally {
      setSaving(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.pageBg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={[styles.flex, { backgroundColor: colors.pageBg }]}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Type toggle */}
        <View style={[styles.typeToggle, { backgroundColor: colors.cardBg }]} accessibilityRole="tablist">
          {(['income', 'expense'] as TransactionType[]).map((t) => (
            <TouchableOpacity
              key={t}
              style={[
                styles.typeBtn,
                type === t && { backgroundColor: t === 'income' ? colors.income : colors.expense },
              ]}
              onPress={() => handleTypeChange(t)}
              accessibilityRole="tab"
              accessibilityLabel={t === 'income' ? 'Income' : 'Expense'}
              accessibilityState={{ selected: type === t }}
            >
              <Text style={[styles.typeBtnText, { color: colors.textMuted }, type === t && { color: colors.white }]}>
                {t === 'income' ? 'Income' : 'Expense'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Amount display */}
        <View style={styles.amountRow} accessible accessibilityLabel={`Amount: $${amountStr}`}>
          <Text style={[styles.currencySymbol, { color: accentColor }]}>$</Text>
          <Text style={[styles.amountText, { color: accentColor }]}>{amountStr}</Text>
        </View>

        {/* Numeric keypad */}
        <View style={[styles.keypad, { backgroundColor: colors.cardBg }]} accessibilityLabel="Numeric keypad">
          {KEYPAD_ROWS.map((row, ri) => (
            <View key={ri} style={styles.keypadRow}>
              {row.map((key) => (
                <TouchableOpacity
                  key={key}
                  style={styles.keypadKey}
                  onPress={() => handleKeyPress(key)}
                  accessibilityLabel={key === '⌫' ? 'Backspace' : key}
                  hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                >
                  <Text style={[styles.keypadKeyText, { color: colors.text }, key === '⌫' && { color: colors.textMuted }]}>
                    {key}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>

        {/* Category picker */}
        <Text style={styles.sectionLabel}>Category</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryRow}
          accessibilityLabel="Category list"
        >
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[
                styles.categoryChip,
                { backgroundColor: colors.cardBg, borderColor: colors.border },
                category === cat.id && { borderColor: accentColor, backgroundColor: accentColor + '18' },
              ]}
              onPress={() => setCategory(cat.id)}
              accessibilityLabel={`Category ${cat.name}`}
              accessibilityState={{ selected: category === cat.id }}
            >
              <Text style={styles.categoryIcon}>{cat.icon}</Text>
              <Text style={[styles.categoryName, { color: colors.text }, category === cat.id && { color: accentColor }]}>
                {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Date selector */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Date</Text>
        <View style={[styles.dateRow, { backgroundColor: colors.cardBg }]}>
          <TouchableOpacity
            onPress={() => handleDateShift(-1)}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel="Previous day"
          >
            <Text style={[styles.dateArrow, { color: colors.primary }]}>‹</Text>
          </TouchableOpacity>
          <Text style={[styles.dateText, { color: colors.text }]}>
            {isToday(date) ? 'Today' : formatDisplayDate(date)}
          </Text>
          <TouchableOpacity
            onPress={() => handleDateShift(1)}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel="Next day"
            disabled={isToday(date)}
          >
            <Text style={[styles.dateArrow, { color: isToday(date) ? colors.border : colors.primary }]}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Note */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          Note <Text style={styles.optional}>(optional)</Text>
        </Text>
        <TextInput
          style={[styles.noteInput, { backgroundColor: colors.cardBg, borderColor: colors.border, color: colors.text }]}
          placeholder="Add a note…"
          placeholderTextColor={colors.textMuted}
          value={note}
          onChangeText={setNote}
          maxLength={100}
          returnKeyType="done"
          accessibilityLabel="Note"
        />

        {/* Error */}
        {error ? <Text style={[styles.errorText, { color: colors.expense }]}>{error}</Text> : null}

        {/* Save button */}
        <Button
          label={saving ? 'Saving…' : 'Save Transaction'}
          color={accentColor}
          loading={saving}
          onPress={handleSave}
          accessibilityLabel="Save transaction"
          style={styles.saveBtn}
        />

        <View style={styles.bottomPad} />
      </ScrollView>

      {/* Success overlay */}
      {success && (
        <Animated.View style={[styles.successOverlay, { opacity: successOpacity }]}>
          <Text style={styles.successCheck}>✓</Text>
          <Text style={styles.successLabel}>Saved!</Text>
        </Animated.View>
      )}
    </KeyboardAvoidingView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { padding: 20 },
  bottomPad: { height: 24 },

  // Type toggle
  typeToggle: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  typeBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },

  // Amount
  amountRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    marginBottom: 20,
  },
  currencySymbol: {
    fontSize: 28,
    fontWeight: '700',
    marginTop: 12,
    marginRight: 2,
  },
  amountText: {
    fontSize: 60,
    fontWeight: '700',
    letterSpacing: -2,
    lineHeight: 68,
  },

  // Keypad
  keypad: {
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginBottom: 24,
  },
  keypadRow: {
    flexDirection: 'row',
  },
  keypadKey: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  keypadKeyText: {
    fontSize: 22,
    fontWeight: '500',
  },

  // Section label
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  optional: {
    fontWeight: '400',
    textTransform: 'none',
    letterSpacing: 0,
    fontSize: 12,
  },

  // Categories
  categoryRow: {
    flexDirection: 'row',
    paddingBottom: 4,
    marginBottom: 24,
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    gap: 6,
  },
  categoryIcon: {
    fontSize: 18,
  },
  categoryName: {
    fontSize: 13,
    fontWeight: '500',
  },

  // Date
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  dateArrow: {
    fontSize: 30,
    lineHeight: 34,
    paddingHorizontal: 4,
  },
  dateText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
  },

  // Note
  noteInput: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    marginBottom: 20,
  },

  // Error
  errorText: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 12,
  },

  // Save button
  saveBtn: {},

  // Success overlay
  successOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(16, 185, 129, 0.93)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successCheck: {
    fontSize: 80,
    color: '#FFFFFF',
    fontWeight: '700',
    lineHeight: 88,
  },
  successLabel: {
    fontSize: 28,
    color: '#FFFFFF',
    fontWeight: '700',
    marginTop: 8,
  },
});

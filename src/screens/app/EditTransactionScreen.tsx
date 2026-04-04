import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from 'react-native';
import { useDatabase } from '@nozbe/watermelondb/react';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Transaction } from '../../database/models/Transaction';
import { TransactionType } from '../../types';
import { useTheme } from '../../theme';
import { Button } from '../../components';
import { captureError } from '../../lib/errorHandler';

// ── Types ─────────────────────────────────────────────────────────────────────

type RouteParams = { transactionId: string };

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
  return toISODate(d) === toISODate(new Date());
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function EditTransactionScreen() {
  const database = useDatabase();
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<{ EditTransaction: RouteParams }, 'EditTransaction'>>();
  const { transactionId } = route.params;

  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);

  // Form state
  const [type, setType] = useState<TransactionType>('expense');
  const [amountStr, setAmountStr] = useState('0');
  const [category, setCategory] = useState('food');
  const [date, setDate] = useState(new Date());
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load transaction on mount
  useEffect(() => {
    const txCollection = database.get<Transaction>('transactions');
    txCollection.find(transactionId).then((tx) => {
      setTransaction(tx);
      setType(tx.type);
      setAmountStr(String(tx.amount));
      setCategory(tx.categoryId);
      setDate(new Date(tx.date + 'T00:00:00'));
      setNote(tx.note ?? '');
      setLoading(false);
    }).catch((e: unknown) => {
      captureError(e, { screen: 'EditTransaction', transactionId });
      setLoading(false);
    });
  }, [transactionId, database]);

  const { colors } = useTheme();
  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const accentColor = type === 'income' ? colors.income : colors.expense;

  // ── Handlers ───────────────────────────────────────────────────────────────

  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    // Reset to default category for the new type if current doesn't belong
    const cats = newType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!cats.find((c) => c.id === category)) {
      setCategory(newType === 'income' ? 'salary' : 'food');
    }
  };

  const handleDateShift = (delta: number) => {
    const next = new Date(date);
    next.setDate(next.getDate() + delta);
    if (delta > 0 && next > new Date()) return;
    setDate(next);
  };

  const handleSave = async () => {
    if (!transaction) return;
    const amount = parseFloat(amountStr);
    if (!amount || amount <= 0) {
      setError('Enter a valid amount');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await database.write(async () => {
        await transaction.update((tx) => {
          tx.type = type;
          tx.amount = amount;
          tx.categoryId = category;
          tx.date = toISODate(date);
          tx.note = note.trim() || null;
          tx.syncedAt = null; // mark as needing sync
        });
      });
      navigation.goBack();
    } catch (e: unknown) {
      setError(captureError(e, { screen: 'EditTransaction', action: 'save' }));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!transaction) return;
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await database.write(async () => {
                await transaction.markAsDeleted();
              });
              navigation.goBack();
            } catch (e: unknown) {
              Alert.alert('Error', captureError(e, { screen: 'EditTransaction', action: 'delete' }));
            }
          },
        },
      ]
    );
  };

  // ── Loading state ──────────────────────────────────────────────────────────

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!transaction) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Transaction not found.</Text>
      </View>
    );
  }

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
              accessibilityState={{ selected: type === t }}
            >
              <Text style={[styles.typeBtnText, { color: colors.textMuted }, type === t && { color: colors.white }]}>
                {t === 'income' ? 'Income' : 'Expense'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Amount input */}
        <View style={styles.amountRow}>
          <Text style={[styles.currencySymbol, { color: accentColor }]}>$</Text>
          <TextInput
            style={[styles.amountInput, { color: accentColor }]}
            value={amountStr}
            onChangeText={(v) => {
              // Allow only valid decimal numbers
              if (/^\d{0,10}(\.\d{0,2})?$/.test(v)) setAmountStr(v);
            }}
            keyboardType="decimal-pad"
            accessibilityLabel="Amount"
          />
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
          label={saving ? 'Saving…' : 'Save Changes'}
          color={accentColor}
          loading={saving}
          onPress={handleSave}
          accessibilityLabel="Save changes"
          style={styles.saveBtn}
        />

        {/* Delete button */}
        <Button
          label="Delete Transaction"
          variant="ghost"
          onPress={handleDelete}
          accessibilityLabel="Delete transaction"
          style={[styles.deleteBtn, { borderColor: colors.expense }]}
        />

        <View style={styles.bottomPad} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { padding: 20 },
  bottomPad: { height: 24 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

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
  amountInput: {
    fontSize: 60,
    fontWeight: '700',
    letterSpacing: -2,
    lineHeight: 68,
    minWidth: 80,
    textAlign: 'left',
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
  categoryIcon: { fontSize: 18 },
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

  // Buttons
  saveBtn: {
    marginBottom: 12,
  },
  deleteBtn: {
    borderWidth: 1.5,
  },
});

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
    }).catch(() => {
      setLoading(false);
    });
  }, [transactionId, database]);

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const accentColor = type === 'income' ? COLORS.income : COLORS.expense;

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
      const msg = e instanceof Error ? e.message : 'Failed to update transaction';
      setError(msg);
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
              const msg = e instanceof Error ? e.message : 'Failed to delete transaction';
              Alert.alert('Error', msg);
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
        <ActivityIndicator size="large" color={COLORS.primary} />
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
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Type toggle */}
        <View style={styles.typeToggle} accessibilityRole="tablist">
          {(['income', 'expense'] as TransactionType[]).map((t) => (
            <TouchableOpacity
              key={t}
              style={[
                styles.typeBtn,
                type === t && { backgroundColor: t === 'income' ? COLORS.income : COLORS.expense },
              ]}
              onPress={() => handleTypeChange(t)}
              accessibilityRole="tab"
              accessibilityState={{ selected: type === t }}
            >
              <Text style={[styles.typeBtnText, type === t && styles.typeBtnActive]}>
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
                category === cat.id && {
                  borderColor: accentColor,
                  backgroundColor: accentColor + '18',
                },
              ]}
              onPress={() => setCategory(cat.id)}
              accessibilityState={{ selected: category === cat.id }}
            >
              <Text style={styles.categoryIcon}>{cat.icon}</Text>
              <Text style={[styles.categoryName, category === cat.id && { color: accentColor }]}>
                {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Date selector */}
        <Text style={styles.sectionLabel}>Date</Text>
        <View style={styles.dateRow}>
          <TouchableOpacity
            onPress={() => handleDateShift(-1)}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel="Previous day"
          >
            <Text style={styles.dateArrow}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.dateText}>
            {isToday(date) ? 'Today' : formatDisplayDate(date)}
          </Text>
          <TouchableOpacity
            onPress={() => handleDateShift(1)}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel="Next day"
            disabled={isToday(date)}
          >
            <Text style={[styles.dateArrow, isToday(date) && styles.dateArrowDisabled]}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Note */}
        <Text style={styles.sectionLabel}>
          Note <Text style={styles.optional}>(optional)</Text>
        </Text>
        <TextInput
          style={styles.noteInput}
          placeholder="Add a note…"
          placeholderTextColor={COLORS.muted}
          value={note}
          onChangeText={setNote}
          maxLength={100}
          returnKeyType="done"
          accessibilityLabel="Note"
        />

        {/* Error */}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {/* Save button */}
        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: accentColor }, saving && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={saving}
          accessibilityLabel="Save changes"
          accessibilityRole="button"
        >
          <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Save Changes'}</Text>
        </TouchableOpacity>

        {/* Delete button */}
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={handleDelete}
          accessibilityLabel="Delete transaction"
          accessibilityRole="button"
        >
          <Text style={styles.deleteBtnText}>Delete Transaction</Text>
        </TouchableOpacity>

        <View style={styles.bottomPad} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ── Colors ────────────────────────────────────────────────────────────────────

const COLORS = {
  primary: '#6366F1',
  income: '#10B981',
  expense: '#EF4444',
  bg: '#F3F4F6',
  card: '#FFFFFF',
  text: '#111827',
  muted: '#6B7280',
  border: '#E5E7EB',
  danger: '#EF4444',
};

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 20 },
  bottomPad: { height: 24 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // Type toggle
  typeToggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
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
    color: COLORS.muted,
  },
  typeBtnActive: {
    color: COLORS.card,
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
    color: COLORS.muted,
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
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    gap: 6,
  },
  categoryIcon: { fontSize: 18 },
  categoryName: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.text,
  },

  // Date
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  dateArrow: {
    fontSize: 30,
    color: COLORS.primary,
    lineHeight: 34,
    paddingHorizontal: 4,
  },
  dateArrowDisabled: { color: COLORS.border },
  dateText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },

  // Note
  noteInput: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
  },

  // Error
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 12,
  },

  // Save button
  saveBtn: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  // Delete button
  deleteBtn: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.danger,
  },
  deleteBtnText: {
    color: COLORS.danger,
    fontSize: 17,
    fontWeight: '600',
  },
});

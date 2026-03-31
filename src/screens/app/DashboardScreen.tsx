import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { useMonthlySummary } from '../../hooks/useMonthlySummary';
import { useCategoryBreakdown, CategoryBreakdownItem } from '../../hooks/useCategoryBreakdown';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount);
}

interface SummaryCardProps {
  label: string;
  amount: number;
  accent: string;
}

function SummaryCard({ label, amount, accent }: SummaryCardProps) {
  return (
    <View style={[styles.card, { borderLeftColor: accent }]}>
      <Text style={styles.cardLabel}>{label}</Text>
      <Text style={[styles.cardAmount, { color: accent }]}>
        {formatCurrency(amount)}
      </Text>
    </View>
  );
}

function CategoryRow({ item, onPress }: { item: CategoryBreakdownItem; onPress: (id: string) => void }) {
  return (
    <TouchableOpacity style={styles.catRow} onPress={() => onPress(item.categoryId)} activeOpacity={0.7}>
      <View style={[styles.catIconBubble, { backgroundColor: (item.color ?? '#6B7280') + '22' }]}>
        <Text style={styles.catIcon}>{item.icon}</Text>
      </View>
      <View style={styles.catMeta}>
        <View style={styles.catNameRow}>
          <Text style={styles.catName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.catAmount}>${item.amount.toFixed(2)}</Text>
        </View>
        <View style={styles.catBarBg}>
          <View style={[styles.catBarFill, { width: `${item.percentage}%`, backgroundColor: COLORS.expense }]} />
        </View>
        <Text style={styles.catPct}>{item.percentage.toFixed(1)}%</Text>
      </View>
    </TouchableOpacity>
  );
}

export default function DashboardScreen() {
  const now = new Date();
  const navigation = useNavigation<any>();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1); // 1-indexed

  const { summary, loading } = useMonthlySummary(year, month);
  const categoryBreakdown = useCategoryBreakdown(year, month);

  const handleCategoryPress = useCallback((categoryId: string) => {
    navigation.navigate('Transactions', { categoryFilter: categoryId });
  }, [navigation]);

  // Animation
  const opacity = useSharedValue(1);
  const prevYearMonth = useRef({ year, month });

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const changeMonth = useCallback(
    (delta: number) => {
      opacity.value = withTiming(0, { duration: 150 }, () => {
        opacity.value = withTiming(1, { duration: 200 });
      });

      setMonth((m) => {
        let newMonth = m + delta;
        let newYear = year;
        if (newMonth < 1) {
          newMonth = 12;
          newYear = year - 1;
        } else if (newMonth > 12) {
          newMonth = 1;
          newYear = year + 1;
        }
        setYear(newYear);
        return newMonth;
      });
    },
    [year, opacity]
  );

  const netColor =
    summary.netCashFlow >= 0 ? COLORS.income : COLORS.expense;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      {/* Month navigator */}
      <View style={styles.monthRow}>
        <TouchableOpacity
          onPress={() => changeMonth(-1)}
          style={styles.navButton}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Text style={styles.navArrow}>‹</Text>
        </TouchableOpacity>

        <Text style={styles.monthLabel}>
          {MONTH_NAMES[month - 1]} {year}
        </Text>

        <TouchableOpacity
          onPress={() => changeMonth(1)}
          style={styles.navButton}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          disabled={year === now.getFullYear() && month === now.getMonth() + 1}
        >
          <Text
            style={[
              styles.navArrow,
              year === now.getFullYear() &&
                month === now.getMonth() + 1 &&
                styles.navDisabled,
            ]}
          >
            ›
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator style={styles.loader} color={COLORS.primary} />
      ) : (
        <Animated.View style={[styles.cardsContainer, animatedStyle]}>
          <SummaryCard
            label="Total Income"
            amount={summary.totalIncome}
            accent={COLORS.income}
          />
          <SummaryCard
            label="Total Expenses"
            amount={summary.totalExpenses}
            accent={COLORS.expense}
          />

          {/* Net cash flow card */}
          <View style={[styles.card, styles.netCard, { borderLeftColor: netColor }]}>
            <Text style={styles.cardLabel}>Net Cash Flow</Text>
            <Text style={[styles.cardAmount, styles.netAmount, { color: netColor }]}>
              {summary.netCashFlow >= 0 ? '+' : ''}
              {formatCurrency(summary.netCashFlow)}
            </Text>
            <Text style={styles.txCount}>
              {summary.transactionCount} transaction
              {summary.transactionCount !== 1 ? 's' : ''}
            </Text>
          </View>
        </Animated.View>
      )}

      {/* Category breakdown */}
      <View style={styles.breakdownSection}>
        <Text style={styles.breakdownTitle}>Spending by Category</Text>
        {categoryBreakdown.length === 0 ? (
          <View style={styles.breakdownEmpty}>
            <Text style={styles.breakdownEmptyText}>No expense data for this month</Text>
          </View>
        ) : (
          categoryBreakdown.map((item) => (
            <CategoryRow key={item.categoryId} item={item} onPress={handleCategoryPress} />
          ))
        )}
      </View>
    </ScrollView>
  );
}

const COLORS = {
  primary: '#6366F1',
  income: '#10B981',
  expense: '#EF4444',
  text: '#111827',
  muted: '#6B7280',
  cardBg: '#FFFFFF',
  pageBg: '#F3F4F6',
  border: '#E5E7EB',
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.pageBg,
  },
  scrollContent: {
    paddingTop: 24,
    paddingBottom: 32,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  navButton: {
    padding: 4,
  },
  navArrow: {
    fontSize: 32,
    color: COLORS.primary,
    lineHeight: 36,
  },
  navDisabled: {
    color: COLORS.border,
  },
  monthLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
  },
  loader: {
    marginTop: 48,
  },
  cardsContainer: {
    paddingHorizontal: 16,
    gap: 12,
  },
  card: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 12,
    padding: 20,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  netCard: {
    marginTop: 4,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  cardAmount: {
    fontSize: 28,
    fontWeight: '700',
  },
  netAmount: {
    fontSize: 32,
  },
  txCount: {
    marginTop: 6,
    fontSize: 13,
    color: COLORS.muted,
  },

  // Category breakdown
  breakdownSection: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  breakdownTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  breakdownEmpty: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  breakdownEmptyText: {
    fontSize: 14,
    color: COLORS.muted,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBg,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  catIconBubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  catIcon: {
    fontSize: 20,
  },
  catMeta: {
    flex: 1,
  },
  catNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  catName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
    marginRight: 8,
  },
  catAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.expense,
  },
  catBarBg: {
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 4,
  },
  catBarFill: {
    height: 4,
    borderRadius: 2,
  },
  catPct: {
    fontSize: 11,
    color: COLORS.muted,
  },
});

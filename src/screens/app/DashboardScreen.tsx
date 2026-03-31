import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { useMonthlySummary } from '../../hooks/useMonthlySummary';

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

export default function DashboardScreen() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1); // 1-indexed

  const { summary, loading } = useMonthlySummary(year, month);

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
    <View style={styles.container}>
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
    </View>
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
    paddingTop: 24,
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
});

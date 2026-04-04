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
import { useCashFlowTrend } from '../../hooks/useCashFlowTrend';
import { useTheme } from '../../theme';
import { Card, CashFlowChart } from '../../components';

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
  const { colors, fontSize, fontWeight } = useTheme();
  return (
    <Card accent={accent}>
      <Text style={[styles.cardLabel, { fontSize: fontSize.base, fontWeight: fontWeight.medium, color: colors.textMuted }]}>{label}</Text>
      <Text style={[styles.cardAmount, { fontSize: fontSize['5xl'], fontWeight: fontWeight.bold, color: accent }]}>
        {formatCurrency(amount)}
      </Text>
    </Card>
  );
}

const CategoryRow = React.memo(function CategoryRow({ item, onPress }: { item: CategoryBreakdownItem; onPress: (id: string) => void }) {
  const { colors, fontSize, fontWeight } = useTheme();
  return (
    <TouchableOpacity
      style={[styles.catRow, { backgroundColor: colors.cardBg }]}
      onPress={() => onPress(item.categoryId)}
      activeOpacity={0.7}
    >
      <View style={[styles.catIconBubble, { backgroundColor: (item.color ?? colors.textMuted) + '22' }]}>
        <Text style={styles.catIcon}>{item.icon}</Text>
      </View>
      <View style={styles.catMeta}>
        <View style={styles.catNameRow}>
          <Text style={[styles.catName, { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text }]} numberOfLines={1}>{item.name}</Text>
          <Text style={[styles.catAmount, { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.expense }]}>${item.amount.toFixed(2)}</Text>
        </View>
        <View style={[styles.catBarBg, { backgroundColor: colors.border }]}>
          <View style={[styles.catBarFill, { width: `${item.percentage}%`, backgroundColor: colors.expense }]} />
        </View>
        <Text style={[styles.catPct, { fontSize: fontSize.xs, color: colors.textMuted }]}>{item.percentage.toFixed(1)}%</Text>
      </View>
    </TouchableOpacity>
  );
});

export default function DashboardScreen() {
  const { colors, fontSize, fontWeight } = useTheme();
  const now = new Date();
  const navigation = useNavigation<any>();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1); // 1-indexed

  const { summary, loading } = useMonthlySummary(year, month);
  const categoryBreakdown = useCategoryBreakdown(year, month);
  const cashFlowTrend = useCashFlowTrend(6);

  const handleCategoryPress = useCallback((categoryId: string) => {
    navigation.navigate('Transactions', { categoryFilter: categoryId });
  }, [navigation]);

  const handleChartMonthPress = useCallback((pressedYear: number, pressedMonth: number) => {
    setYear(pressedYear);
    setMonth(pressedMonth);
  }, []);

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

  const netColor = summary.netCashFlow >= 0 ? colors.income : colors.expense;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.pageBg }]} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      {/* Month navigator */}
      <View style={styles.monthRow}>
        <TouchableOpacity
          onPress={() => changeMonth(-1)}
          style={styles.navButton}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessibilityLabel="Previous month"
          accessibilityRole="button"
        >
          <Text style={[styles.navArrow, { color: colors.primary }]}>‹</Text>
        </TouchableOpacity>

        <Text style={[styles.monthLabel, { fontSize: fontSize['3xl'], fontWeight: fontWeight.bold, color: colors.text }]}>
          {MONTH_NAMES[month - 1]} {year}
        </Text>

        <TouchableOpacity
          onPress={() => changeMonth(1)}
          style={styles.navButton}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          disabled={year === now.getFullYear() && month === now.getMonth() + 1}
          accessibilityLabel="Next month"
          accessibilityRole="button"
        >
          <Text
            style={[
              styles.navArrow,
              { color: colors.primary },
              year === now.getFullYear() && month === now.getMonth() + 1 && { color: colors.border },
            ]}
          >
            ›
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator style={styles.loader} color={colors.primary} />
      ) : (
        <Animated.View style={[styles.cardsContainer, animatedStyle]}>
          <SummaryCard label="Total Income" amount={summary.totalIncome} accent={colors.income} />
          <SummaryCard label="Total Expenses" amount={summary.totalExpenses} accent={colors.expense} />

          {/* Net cash flow card */}
          <Card accent={netColor} style={styles.netCard}>
            <Text style={[styles.cardLabel, { fontSize: fontSize.base, fontWeight: fontWeight.medium, color: colors.textMuted }]}>Net Cash Flow</Text>
            <Text style={[styles.netAmount, { fontSize: fontSize['6xl'], fontWeight: fontWeight.bold, color: netColor }]}>
              {summary.netCashFlow >= 0 ? '+' : ''}{formatCurrency(summary.netCashFlow)}
            </Text>
            <Text style={[styles.txCount, { fontSize: fontSize.base, color: colors.textMuted }]}>
              {summary.transactionCount} transaction{summary.transactionCount !== 1 ? 's' : ''}
            </Text>
          </Card>
        </Animated.View>
      )}

      {/* Cash flow trend chart */}
      <View style={styles.trendSection}>
        <Text style={[styles.breakdownTitle, { fontSize: fontSize.base, fontWeight: fontWeight.semibold, color: colors.textMuted }]}>
          6-Month Cash Flow
        </Text>
        <Card>
          <CashFlowChart
            data={cashFlowTrend}
            selectedMonth={{ year, month }}
            onMonthPress={handleChartMonthPress}
          />
        </Card>
      </View>

      {/* Category breakdown */}
      <View style={styles.breakdownSection}>
        <Text style={[styles.breakdownTitle, { fontSize: fontSize.base, fontWeight: fontWeight.semibold, color: colors.textMuted }]}>Spending by Category</Text>
        {categoryBreakdown.length === 0 ? (
          <Card>
            <Text style={[styles.breakdownEmptyText, { fontSize: fontSize.md, color: colors.textMuted }]}>No expense data for this month</Text>
          </Card>
        ) : (
          categoryBreakdown.map((item) => (
            <CategoryRow key={item.categoryId} item={item} onPress={handleCategoryPress} />
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    lineHeight: 36,
  },
  monthLabel: {
    flex: 1,
    textAlign: 'center',
  },
  loader: {
    marginTop: 48,
  },
  cardsContainer: {
    paddingHorizontal: 16,
    gap: 12,
  },
  netCard: {
    marginTop: 4,
  },
  cardLabel: {
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  cardAmount: {},
  netAmount: {},
  txCount: {
    marginTop: 6,
  },

  // Trend chart section
  trendSection: {
    marginTop: 24,
    paddingHorizontal: 16,
  },

  // Category breakdown
  breakdownSection: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  breakdownTitle: {
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  breakdownEmptyText: {},
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
    flex: 1,
    marginRight: 8,
  },
  catAmount: {},
  catBarBg: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 4,
  },
  catBarFill: {
    height: 4,
    borderRadius: 2,
  },
  catPct: {},
});

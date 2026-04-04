import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CashFlowMonth } from '../hooks/useCashFlowTrend';
import { useTheme } from '../theme';

const BAR_MAX_HEIGHT = 80;
const BAR_WIDTH = 10;
const BAR_GAP = 2;
const GROUP_GAP = 8;

function formatShort(amount: number): string {
  if (amount >= 1000) return `$${(amount / 1000).toFixed(1)}k`;
  return `$${amount.toFixed(0)}`;
}

interface CashFlowChartProps {
  data: CashFlowMonth[];
  selectedMonth?: { year: number; month: number } | null;
  onMonthPress: (year: number, month: number) => void;
}

export function CashFlowChart({ data, selectedMonth, onMonthPress }: CashFlowChartProps) {
  const { colors } = useTheme();

  const maxValue = Math.max(...data.flatMap((d) => [d.income, d.expense]), 1);

  const incomeHeight = (amount: number) =>
    Math.max(2, Math.round((amount / maxValue) * BAR_MAX_HEIGHT));
  const expenseHeight = (amount: number) =>
    Math.max(2, Math.round((amount / maxValue) * BAR_MAX_HEIGHT));

  return (
    <View style={styles.container}>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.income }]} />
          <Text style={[styles.legendLabel, { color: colors.textMuted }]}>Income</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.expense }]} />
          <Text style={[styles.legendLabel, { color: colors.textMuted }]}>Expense</Text>
        </View>
      </View>

      <View style={styles.chart}>
        {/* Y-axis hint */}
        <Text style={[styles.yLabel, { color: colors.textMuted }]}>{formatShort(maxValue)}</Text>

        {/* Bar groups */}
        <View style={styles.groups}>
          {data.map((slot) => {
            const isSelected =
              selectedMonth?.year === slot.year && selectedMonth?.month === slot.month;
            const iH = incomeHeight(slot.income);
            const eH = expenseHeight(slot.expense);

            return (
              <TouchableOpacity
                key={`${slot.year}-${slot.month}`}
                style={[
                  styles.group,
                  isSelected && { backgroundColor: colors.primary + '12', borderRadius: 6 },
                ]}
                onPress={() => onMonthPress(slot.year, slot.month)}
                accessibilityLabel={`${slot.label} ${slot.year}: income ${formatShort(slot.income)}, expense ${formatShort(slot.expense)}`}
                accessibilityState={{ selected: isSelected }}
                activeOpacity={0.7}
              >
                <View style={styles.bars}>
                  {/* Income bar */}
                  <View
                    style={[
                      styles.bar,
                      {
                        height: iH,
                        backgroundColor: colors.income,
                        marginTop: BAR_MAX_HEIGHT - iH,
                        opacity: slot.income === 0 ? 0.25 : 1,
                      },
                    ]}
                  />
                  {/* Expense bar */}
                  <View
                    style={[
                      styles.bar,
                      {
                        height: eH,
                        backgroundColor: colors.expense,
                        marginTop: BAR_MAX_HEIGHT - eH,
                        opacity: slot.expense === 0 ? 0.25 : 1,
                      },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    styles.xLabel,
                    { color: isSelected ? colors.primary : colors.textMuted },
                    isSelected && { fontWeight: '700' },
                  ]}
                >
                  {slot.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Baseline */}
        <View style={[styles.baseline, { backgroundColor: colors.border }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    fontSize: 11,
  },
  chart: {
    position: 'relative',
  },
  yLabel: {
    fontSize: 10,
    position: 'absolute',
    top: 0,
    left: 0,
  },
  groups: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingTop: 16,
    paddingBottom: 4,
    paddingHorizontal: 8,
  },
  group: {
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: BAR_GAP,
    height: BAR_MAX_HEIGHT,
  },
  bar: {
    width: BAR_WIDTH,
    borderRadius: 3,
  },
  xLabel: {
    fontSize: 10,
    marginTop: 4,
  },
  baseline: {
    height: 1,
    marginHorizontal: 8,
  },
});

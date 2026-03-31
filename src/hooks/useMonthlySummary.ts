import { useEffect, useMemo } from 'react';
import { useAuthStore } from '../store/authStore';
import { useTransactionStore } from '../store/transactionStore';
import { MonthlySummary } from '../types';

export function useMonthlySummary(year: number, month: number): {
  summary: MonthlySummary;
  loading: boolean;
  error: string | null;
} {
  const user = useAuthStore((s) => s.user);
  const { fetchMonth, getMonthTransactions, loading, error } = useTransactionStore();

  useEffect(() => {
    if (user?.id) {
      fetchMonth(user.id, year, month);
    }
  }, [user?.id, year, month]);

  const transactions = getMonthTransactions(year, month);

  const summary = useMemo<MonthlySummary>(() => {
    let totalIncome = 0;
    let totalExpenses = 0;

    for (const t of transactions) {
      if (t.type === 'income') {
        totalIncome += t.amount;
      } else {
        totalExpenses += t.amount;
      }
    }

    return {
      year,
      month,
      totalIncome,
      totalExpenses,
      netCashFlow: totalIncome - totalExpenses,
      transactionCount: transactions.length,
    };
  }, [transactions, year, month]);

  return { summary, loading, error };
}

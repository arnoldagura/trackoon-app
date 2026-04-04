import { useState, useEffect } from 'react';
import { useDatabase } from '@nozbe/watermelondb/react';
import { Q } from '@nozbe/watermelondb';
import { Transaction } from '../database/models/Transaction';
import { useAuthStore } from '../store/authStore';

export interface CashFlowMonth {
  year: number;
  month: number; // 1-12
  label: string; // 'Jan', 'Feb', etc.
  income: number;
  expense: number;
}

const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function buildMonthSlots(count: number): CashFlowMonth[] {
  const now = new Date();
  const slots: CashFlowMonth[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    slots.push({
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      label: MONTH_ABBR[d.getMonth()],
      income: 0,
      expense: 0,
    });
  }
  return slots;
}

/**
 * Returns aggregated income/expense data for the last `monthCount` months.
 * Reacts live to WatermelonDB changes.
 */
export function useCashFlowTrend(monthCount = 6): CashFlowMonth[] {
  const database = useDatabase();
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const [data, setData] = useState<CashFlowMonth[]>(() => buildMonthSlots(monthCount));

  useEffect(() => {
    if (!userId) return;

    const slots = buildMonthSlots(monthCount);
    const startDate = `${slots[0].year}-${String(slots[0].month).padStart(2, '0')}-01`;
    const lastSlot = slots[slots.length - 1];
    const lastDay = new Date(lastSlot.year, lastSlot.month, 0).getDate();
    const endDate = `${lastSlot.year}-${String(lastSlot.month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

    const txCollection = database.get<Transaction>('transactions');

    const sub = txCollection
      .query(
        Q.where('user_id', userId),
        Q.where('date', Q.gte(startDate)),
        Q.where('date', Q.lte(endDate))
      )
      .observe()
      .subscribe((txList) => {
        const fresh = buildMonthSlots(monthCount);

        for (const tx of txList) {
          // date is 'YYYY-MM-DD'
          const txYear = parseInt(tx.date.slice(0, 4), 10);
          const txMonth = parseInt(tx.date.slice(5, 7), 10);
          const slot = fresh.find((s) => s.year === txYear && s.month === txMonth);
          if (!slot) continue;
          if (tx.type === 'income') {
            slot.income += tx.amount;
          } else {
            slot.expense += tx.amount;
          }
        }

        setData(fresh);
      });

    return () => sub.unsubscribe();
  }, [userId, database, monthCount]);

  return data;
}

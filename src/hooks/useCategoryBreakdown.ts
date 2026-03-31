import { useState, useEffect } from 'react';
import { useDatabase } from '@nozbe/watermelondb/react';
import { Q } from '@nozbe/watermelondb';
import { Transaction } from '../database/models/Transaction';
import { Category } from '../database/models/Category';
import { useAuthStore } from '../store/authStore';

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  icon: string;
  color: string;
  amount: number;
  percentage: number;
}

export function useCategoryBreakdown(year: number, month: number): CategoryBreakdownItem[] {
  const database = useDatabase();
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const [items, setItems] = useState<CategoryBreakdownItem[]>([]);

  useEffect(() => {
    if (!userId) return;

    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endYear = month === 12 ? year + 1 : year;
    const endMonth = month === 12 ? 1 : month + 1;
    const endDate = `${endYear}-${String(endMonth).padStart(2, '0')}-01`;

    const txCollection = database.get<Transaction>('transactions');
    const catCollection = database.get<Category>('categories');

    const txSub = txCollection
      .query(
        Q.where('user_id', userId),
        Q.where('type', 'expense'),
        Q.where('date', Q.gte(startDate)),
        Q.where('date', Q.lt(endDate))
      )
      .observe()
      .subscribe((txList) => {
        catCollection
          .query(Q.where('user_id', userId))
          .fetch()
          .then((catList) => {
            const catMap: Record<string, Category> = {};
            catList.forEach((c) => { catMap[c.id] = c; });

            // Sum amounts per category
            const totals: Record<string, number> = {};
            for (const tx of txList) {
              totals[tx.categoryId] = (totals[tx.categoryId] ?? 0) + tx.amount;
            }

            const totalExpenses = Object.values(totals).reduce((a, b) => a + b, 0);

            const breakdown: CategoryBreakdownItem[] = Object.entries(totals)
              .map(([categoryId, amount]) => {
                const cat = catMap[categoryId];
                return {
                  categoryId,
                  name: cat?.name ?? 'Uncategorized',
                  icon: cat?.icon ?? '📦',
                  color: cat?.color ?? '#6B7280',
                  amount,
                  percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
                };
              })
              .sort((a, b) => b.amount - a.amount);

            setItems(breakdown);
          });
      });

    return () => txSub.unsubscribe();
  }, [userId, database, year, month]);

  return items;
}

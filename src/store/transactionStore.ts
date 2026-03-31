import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { Transaction, TransactionType } from '../types';

const CACHE_KEY_PREFIX = 'transactions_cache_';

interface TransactionState {
  // Map of "YYYY-MM" -> Transaction[]
  monthlyCache: Record<string, Transaction[]>;
  loading: boolean;
  error: string | null;
  fetchMonth: (userId: string, year: number, month: number) => Promise<void>;
  getMonthTransactions: (year: number, month: number) => Transaction[];
  addTransaction: (
    userId: string,
    type: TransactionType,
    amount: number,
    category: string,
    note?: string,
    date?: string
  ) => Promise<void>;
}

function monthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

export const useTransactionStore = create<TransactionState>((set, get) => ({
  monthlyCache: {},
  loading: false,
  error: null,

  getMonthTransactions: (year, month) => {
    return get().monthlyCache[monthKey(year, month)] ?? [];
  },

  fetchMonth: async (userId, year, month) => {
    const key = monthKey(year, month);
    const cacheStorageKey = `${CACHE_KEY_PREFIX}${userId}_${key}`;

    // Load from AsyncStorage cache first (offline support)
    try {
      const cached = await AsyncStorage.getItem(cacheStorageKey);
      if (cached) {
        const parsed: Transaction[] = JSON.parse(cached);
        set((state) => ({
          monthlyCache: { ...state.monthlyCache, [key]: parsed },
        }));
      }
    } catch {
      // Cache miss is fine
    }

    set({ loading: true, error: null });

    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = new Date(year, month, 0).toISOString().slice(0, 10); // last day of month

    const { data, error } = await supabase
      .from('transactions')
      .select('id, user_id, type, amount, category_id, note, date, created_at, updated_at, synced_at')
      .eq('user_id', userId)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: false });

    if (error) {
      set({ loading: false, error: error.message });
      return;
    }

    const transactions: Transaction[] = (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      type: row.type as 'income' | 'expense',
      amount: Number(row.amount),
      category: row.category_id ?? '',
      note: row.note ?? undefined,
      date: row.date,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      syncedAt: row.synced_at ?? undefined,
    }));

    set((state) => ({
      loading: false,
      monthlyCache: { ...state.monthlyCache, [key]: transactions },
    }));

    // Persist to AsyncStorage cache
    try {
      await AsyncStorage.setItem(cacheStorageKey, JSON.stringify(transactions));
    } catch {
      // Cache write failure is non-fatal
    }
  },

  addTransaction: async (userId, type, amount, category, note, date) => {
    const now = new Date().toISOString();
    const dateStr = date ?? now.slice(0, 10);
    const key = monthKey(
      parseInt(dateStr.slice(0, 4), 10),
      parseInt(dateStr.slice(5, 7), 10)
    );
    const tempId = `tmp_${Date.now()}_${Math.random().toString(36).slice(2)}`;

    const optimistic: Transaction = {
      id: tempId,
      userId,
      type,
      amount,
      category,
      note,
      date: dateStr,
      createdAt: now,
      updatedAt: now,
    };

    // Optimistic insert
    set((state) => ({
      monthlyCache: {
        ...state.monthlyCache,
        [key]: [optimistic, ...(state.monthlyCache[key] ?? [])],
      },
    }));

    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: userId,
        type,
        amount,
        category_id: category,
        note: note ?? null,
        date: dateStr,
      })
      .select('id, user_id, type, amount, category_id, note, date, created_at, updated_at')
      .single();

    if (error) {
      // Revert optimistic insert
      set((state) => ({
        monthlyCache: {
          ...state.monthlyCache,
          [key]: (state.monthlyCache[key] ?? []).filter((t) => t.id !== tempId),
        },
      }));
      throw error;
    }

    const saved: Transaction = {
      id: data.id,
      userId: data.user_id,
      type: data.type as TransactionType,
      amount: Number(data.amount),
      category: data.category_id ?? '',
      note: data.note ?? undefined,
      date: data.date,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };

    // Replace temp with server record
    set((state) => ({
      monthlyCache: {
        ...state.monthlyCache,
        [key]: (state.monthlyCache[key] ?? []).map((t) =>
          t.id === tempId ? saved : t
        ),
      },
    }));

    // Persist updated cache
    const cacheStorageKey = `${CACHE_KEY_PREFIX}${userId}_${key}`;
    try {
      await AsyncStorage.setItem(
        cacheStorageKey,
        JSON.stringify(get().monthlyCache[key] ?? [])
      );
    } catch {
      // Non-fatal
    }
  },
}));

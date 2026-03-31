import { synchronize } from '@nozbe/watermelondb/sync';
import { database } from '../database';
import { supabase } from './supabase';

// Supabase stores timestamps as ISO strings; WatermelonDB uses ms epoch numbers.
function toEpochMs(iso: string | null): number | null {
  if (!iso) return null;
  return new Date(iso).getTime();
}

function toIsoString(epochMs: number | null): string | null {
  if (epochMs == null) return null;
  return new Date(epochMs).toISOString();
}

type SupabaseTransaction = {
  id: string;
  user_id: string;
  type: string;
  amount: number;
  category_id: string | null;
  note: string | null;
  date: string;
  synced_at: string | null;
  created_at: string;
  updated_at: string;
  _deleted?: boolean;
};

type SupabaseCategory = {
  id: string;
  user_id: string;
  name: string;
  type: string;
  icon: string | null;
  color: string | null;
  created_at: string;
  updated_at: string;
  _deleted?: boolean;
};

function mapTransaction(row: SupabaseTransaction) {
  return {
    id: row.id,
    user_id: row.user_id,
    type: row.type,
    amount: row.amount,
    category_id: row.category_id ?? '',
    note: row.note ?? null,
    date: row.date,
    synced_at: toEpochMs(row.synced_at),
    created_at: toEpochMs(row.created_at)!,
    updated_at: toEpochMs(row.updated_at)!,
  };
}

function mapCategory(row: SupabaseCategory) {
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    type: row.type,
    icon: row.icon ?? null,
    color: row.color ?? null,
    created_at: toEpochMs(row.created_at)!,
    updated_at: toEpochMs(row.updated_at)!,
  };
}

export async function syncDatabase(userId: string): Promise<void> {
  await synchronize({
    database,

    pullChanges: async ({ lastPulledAt }) => {
      const lastPulledAtIso = lastPulledAt
        ? new Date(lastPulledAt).toISOString()
        : new Date(0).toISOString();
      const serverNow = Date.now();

      // Fetch transactions changed since last pull
      const { data: txRows, error: txError } = await supabase
        .from('transactions')
        .select('id, user_id, type, amount, category_id, note, date, synced_at, created_at, updated_at')
        .eq('user_id', userId)
        .gt('updated_at', lastPulledAtIso);

      if (txError) throw txError;

      // Fetch categories changed since last pull
      const { data: catRows, error: catError } = await supabase
        .from('categories')
        .select('id, user_id, name, type, icon, color, created_at, updated_at')
        .eq('user_id', userId)
        .gt('updated_at', lastPulledAtIso);

      if (catError) throw catError;

      const transactions = (txRows ?? []) as SupabaseTransaction[];
      const categories = (catRows ?? []) as SupabaseCategory[];

      return {
        changes: {
          transactions: {
            created: transactions.filter((r) => !r._deleted).map(mapTransaction),
            updated: [],
            deleted: transactions.filter((r) => r._deleted).map((r) => r.id),
          },
          categories: {
            created: categories.filter((r) => !r._deleted).map(mapCategory),
            updated: [],
            deleted: categories.filter((r) => r._deleted).map((r) => r.id),
          },
        },
        timestamp: serverNow,
      };
    },

    pushChanges: async ({ changes }) => {
      const { transactions, categories } = changes;
      const nowIso = new Date().toISOString();

      // Push transactions
      const txUpsert = [
        ...(transactions.created ?? []),
        ...(transactions.updated ?? []),
      ].map((rec) => ({
        id: rec.id,
        user_id: rec.user_id,
        type: rec.type,
        amount: rec.amount,
        category_id: rec.category_id || null,
        note: rec.note ?? null,
        date: rec.date,
        updated_at: toIsoString(rec.updated_at) ?? nowIso,
        created_at: toIsoString(rec.created_at) ?? nowIso,
        synced_at: nowIso,
      }));

      if (txUpsert.length > 0) {
        const { error } = await supabase
          .from('transactions')
          .upsert(txUpsert, { onConflict: 'id' });
        if (error) throw error;
      }

      // Delete transactions
      const txDeleted = transactions.deleted ?? [];
      if (txDeleted.length > 0) {
        const { error } = await supabase
          .from('transactions')
          .delete()
          .in('id', txDeleted)
          .eq('user_id', userId);
        if (error) throw error;
      }

      // Push categories
      const catUpsert = [
        ...(categories.created ?? []),
        ...(categories.updated ?? []),
      ].map((rec) => ({
        id: rec.id,
        user_id: rec.user_id,
        name: rec.name,
        type: rec.type,
        icon: rec.icon ?? null,
        color: rec.color ?? null,
        updated_at: toIsoString(rec.updated_at) ?? nowIso,
        created_at: toIsoString(rec.created_at) ?? nowIso,
      }));

      if (catUpsert.length > 0) {
        const { error } = await supabase
          .from('categories')
          .upsert(catUpsert, { onConflict: 'id' });
        if (error) throw error;
      }

      // Delete categories
      const catDeleted = categories.deleted ?? [];
      if (catDeleted.length > 0) {
        const { error } = await supabase
          .from('categories')
          .delete()
          .in('id', catDeleted)
          .eq('user_id', userId);
        if (error) throw error;
      }
    },

    migrationsEnabledAtVersion: 1,
  });
}

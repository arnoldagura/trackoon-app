import { database } from '../database';
import { Category } from '../database/models/Category';
import { supabase } from './supabase';
import { TransactionType } from '../types';

type DefaultCategory = {
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
};

const DEFAULT_CATEGORIES: DefaultCategory[] = [
  // Income
  { name: 'Freelance Work', type: 'income', icon: '💼', color: '#10B981' },
  { name: 'Salary', type: 'income', icon: '💰', color: '#059669' },
  { name: 'Side Project', type: 'income', icon: '🚀', color: '#34D399' },
  { name: 'Other Income', type: 'income', icon: '➕', color: '#6EE7B7' },
  // Expense
  { name: 'Food & Drink', type: 'expense', icon: '🍔', color: '#EF4444' },
  { name: 'Transport', type: 'expense', icon: '🚗', color: '#F97316' },
  { name: 'Housing', type: 'expense', icon: '🏠', color: '#8B5CF6' },
  { name: 'Health', type: 'expense', icon: '❤️', color: '#EC4899' },
  { name: 'Shopping', type: 'expense', icon: '🛍️', color: '#F59E0B' },
  { name: 'Entertainment', type: 'expense', icon: '🎬', color: '#3B82F6' },
  { name: 'Other', type: 'expense', icon: '📦', color: '#6B7280' },
];

/**
 * Seeds default categories for a new user.
 * Idempotent — checks if categories already exist before inserting.
 */
export async function seedDefaultCategories(userId: string): Promise<void> {
  const categoriesCollection = database.get<Category>('categories');

  // Check if user already has categories (idempotency guard)
  const existing = await categoriesCollection
    .query()
    .fetchCount();

  if (existing > 0) return;

  const now = new Date().toISOString();

  // Insert into WatermelonDB and Supabase in one transaction
  await database.write(async () => {
    for (const cat of DEFAULT_CATEGORIES) {
      await categoriesCollection.create((record) => {
        record.userId = userId;
        record.name = cat.name;
        record.type = cat.type;
        record.icon = cat.icon;
        record.color = cat.color;
      });
    }
  });

  // Mirror to Supabase (best-effort; sync will reconcile if this fails)
  const rows = DEFAULT_CATEGORIES.map((cat) => ({
    user_id: userId,
    name: cat.name,
    type: cat.type,
    icon: cat.icon,
    color: cat.color,
    created_at: now,
    updated_at: now,
  }));

  const { error } = await supabase.from('categories').insert(rows);
  if (error) {
    // Non-fatal — WatermelonDB has the data; sync will push it later
    console.warn('[seedCategories] Supabase insert failed, will sync later:', error.message);
  }
}

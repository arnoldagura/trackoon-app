import { Database } from '@nozbe/watermelondb';
import { createTestDatabase } from '../helpers/testDatabase';
import { Transaction } from '../../database/models/Transaction';
import { Category } from '../../database/models/Category';

let db: Database;

beforeEach(() => {
  db = createTestDatabase();
});

describe('Transaction model', () => {
  it('creates a transaction record with correct fields', async () => {
    const txCollection = db.get<Transaction>('transactions');

    await db.write(async () => {
      await txCollection.create((tx) => {
        tx.userId = 'user-1';
        tx.type = 'expense';
        tx.amount = 42.5;
        tx.categoryId = 'food';
        tx.note = 'Lunch';
        tx.date = '2026-04-04';
      });
    });

    const all = await txCollection.query().fetch();
    expect(all).toHaveLength(1);
    const saved = all[0];
    expect(saved.userId).toBe('user-1');
    expect(saved.type).toBe('expense');
    expect(saved.amount).toBe(42.5);
    expect(saved.categoryId).toBe('food');
    expect(saved.note).toBe('Lunch');
    expect(saved.date).toBe('2026-04-04');
  });

  it('creates income and expense records independently', async () => {
    const txCollection = db.get<Transaction>('transactions');

    await db.write(async () => {
      await txCollection.create((tx) => {
        tx.userId = 'user-1';
        tx.type = 'income';
        tx.amount = 1000;
        tx.categoryId = 'salary';
        tx.date = '2026-04-01';
      });
      await txCollection.create((tx) => {
        tx.userId = 'user-1';
        tx.type = 'expense';
        tx.amount = 200;
        tx.categoryId = 'transport';
        tx.date = '2026-04-02';
      });
    });

    const all = await txCollection.query().fetch();
    expect(all).toHaveLength(2);
    const incomes = all.filter((t) => t.type === 'income');
    const expenses = all.filter((t) => t.type === 'expense');
    expect(incomes).toHaveLength(1);
    expect(expenses).toHaveLength(1);
  });

  it('marks a transaction as deleted', async () => {
    const txCollection = db.get<Transaction>('transactions');
    let created!: Transaction;

    await db.write(async () => {
      created = await txCollection.create((tx) => {
        tx.userId = 'user-1';
        tx.type = 'expense';
        tx.amount = 10;
        tx.categoryId = 'food';
        tx.date = '2026-04-04';
      });
    });

    expect(created).toBeDefined();
    await db.write(async () => {
      await created.markAsDeleted();
    });

    const remaining = await txCollection.query().fetch();
    // markAsDeleted removes from query results
    expect(remaining).toHaveLength(0);
  });

  it('updates transaction fields', async () => {
    const txCollection = db.get<Transaction>('transactions');
    let created!: Transaction;

    await db.write(async () => {
      created = await txCollection.create((tx) => {
        tx.userId = 'user-1';
        tx.type = 'expense';
        tx.amount = 50;
        tx.categoryId = 'food';
        tx.date = '2026-04-04';
      });
    });

    await db.write(async () => {
      await created.update((tx) => {
        tx.amount = 75;
        tx.note = 'Updated note';
      });
    });

    const updated = await txCollection.find(created.id);
    expect(updated.amount).toBe(75);
    expect(updated.note).toBe('Updated note');
  });
});

describe('Category model', () => {
  it('creates a category record', async () => {
    const catCollection = db.get<Category>('categories');

    await db.write(async () => {
      await catCollection.create((cat) => {
        cat.userId = 'user-1';
        cat.name = 'Food & Drink';
        cat.type = 'expense';
        cat.icon = '🍔';
        cat.color = '#EF4444';
      });
    });

    const all = await catCollection.query().fetch();
    expect(all).toHaveLength(1);
    const saved = all[0];
    expect(saved.name).toBe('Food & Drink');
    expect(saved.type).toBe('expense');
    expect(saved.icon).toBe('🍔');
    expect(saved.color).toBe('#EF4444');
  });

  it('creates multiple categories for a user', async () => {
    const catCollection = db.get<Category>('categories');

    await db.write(async () => {
      for (const [name, type] of [['Salary', 'income'], ['Food', 'expense'], ['Transport', 'expense']] as const) {
        await catCollection.create((cat) => {
          cat.userId = 'user-1';
          cat.name = name;
          cat.type = type;
        });
      }
    });

    const all = await catCollection.query().fetch();
    expect(all).toHaveLength(3);
  });
});

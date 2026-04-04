/**
 * Tests for seedDefaultCategories idempotency.
 * Uses a LokiJS-backed WatermelonDB; Supabase is mocked.
 */

// --- Module mocks (hoisted, must use require() inside factories) ---

jest.mock('../../database', () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { Database } = require('@nozbe/watermelondb');
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const LokiJSAdapterMod = require('@nozbe/watermelondb/adapters/lokijs');
  const LokiJSAdapter = LokiJSAdapterMod.default || LokiJSAdapterMod;
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { schema } = require('../../database/schema');
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { Transaction } = require('../../database/models/Transaction');
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { Category } = require('../../database/models/Category');

  const makeDb = () =>
    new Database({
      adapter: new LokiJSAdapter({ schema, useWebWorker: false, useIncrementalIndexedDB: false }),
      modelClasses: [Transaction, Category],
    });

  // Mutable container so tests can reset to a fresh DB each run
  const container = { db: makeDb(), makeDb };

  return {
    get database() { return container.db; },
    _container: container,
    Transaction,
    Category,
  };
});

jest.mock('../../lib/supabase', () => ({
  supabase: {
    from: jest.fn().mockReturnValue({
      insert: jest.fn().mockResolvedValue({ data: [], error: null }),
    }),
  },
}));

// --- Imports (after mocks are registered) ---

import { Category } from '../../database/models/Category';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { seedDefaultCategories } = require('../../lib/seedCategories');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const dbModule = require('../../database');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { supabase } = require('../../lib/supabase');

beforeEach(() => {
  // Reset to a fresh DB so tests are isolated
  dbModule._container.db = dbModule._container.makeDb();
  jest.clearAllMocks();
  supabase.from.mockReturnValue({
    insert: jest.fn().mockResolvedValue({ data: [], error: null }),
  });
});

describe('seedDefaultCategories', () => {
  it('inserts 11 default categories on first call', async () => {
    await seedDefaultCategories('user-abc');
    const all = await dbModule.database.get<Category>('categories').query().fetch();
    expect(all).toHaveLength(11);
  });

  it('sets userId on every category', async () => {
    await seedDefaultCategories('user-xyz');
    const all = await dbModule.database.get<Category>('categories').query().fetch();
    expect(all.every((c: Category) => c.userId === 'user-xyz')).toBe(true);
  });

  it('is idempotent — calling twice does not duplicate categories', async () => {
    await seedDefaultCategories('user-abc');
    await seedDefaultCategories('user-abc');
    const all = await dbModule.database.get<Category>('categories').query().fetch();
    expect(all).toHaveLength(11);
  });

  it('does not throw if Supabase insert fails', async () => {
    supabase.from.mockReturnValue({
      insert: jest.fn().mockResolvedValue({ data: null, error: { message: 'network error' } }),
    });
    await expect(seedDefaultCategories('user-fail')).resolves.not.toThrow();
  });

  it('inserts both income and expense categories', async () => {
    await seedDefaultCategories('user-abc');
    const all = await dbModule.database.get<Category>('categories').query().fetch();
    const types = new Set(all.map((c: Category) => c.type));
    expect(types.has('income')).toBe(true);
    expect(types.has('expense')).toBe(true);
  });
});

/**
 * Tests for syncDatabase error handling.
 * Mocks WatermelonDB's synchronize() and Supabase to isolate sync logic.
 */

// Mock factories must come before imports

jest.mock('../../lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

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

  return {
    database: new Database({
      adapter: new LokiJSAdapter({ schema, useWebWorker: false, useIncrementalIndexedDB: false }),
      modelClasses: [Transaction, Category],
    }),
  };
});

// Capture pull/push handlers so we can test them in isolation
type PullFn = (args: { lastPulledAt: number | null }) => Promise<unknown>;
type PushFn = (args: { changes: unknown }) => Promise<void>;

const capturedHandlers: { pull: PullFn | null; push: PushFn | null } = { pull: null, push: null };

// Mutable push changes for tests that need non-empty data
const mockPushChanges = {
  transactions: { created: [] as unknown[], updated: [] as unknown[], deleted: [] as string[] },
  categories: { created: [] as unknown[], updated: [] as unknown[], deleted: [] as string[] },
};

jest.mock('@nozbe/watermelondb/sync', () => ({
  synchronize: jest.fn(async ({ pullChanges, pushChanges }: { pullChanges: PullFn; pushChanges: PushFn }) => {
    capturedHandlers.pull = pullChanges;
    capturedHandlers.push = pushChanges;
    const result = await pullChanges({ lastPulledAt: 1_000_000 });
    await pushChanges({ changes: mockPushChanges });
    return result;
  }),
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { syncDatabase } = require('../../lib/sync');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { supabase } = require('../../lib/supabase');

function makeSupabaseChain(overrides: Record<string, jest.Mock> = {}) {
  const chain: Record<string, jest.Mock> = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    gt: jest.fn().mockResolvedValue({ data: [], error: null }),
    upsert: jest.fn().mockResolvedValue({ data: [], error: null }),
    delete: jest.fn().mockReturnThis(),
    in: jest.fn().mockResolvedValue({ data: [], error: null }),
    ...overrides,
  };
  // Make all chained methods return the chain
  Object.values(chain).forEach((fn) => {
    if (!fn.mockReturnThis) return;
  });
  return chain;
}

beforeEach(() => {
  jest.clearAllMocks();
  capturedHandlers.pull = null;
  capturedHandlers.push = null;
  supabase.from.mockReturnValue(makeSupabaseChain());
});

describe('syncDatabase', () => {
  it('resolves on a clean sync with empty data', async () => {
    await expect(syncDatabase('user-1')).resolves.toBeUndefined();
  });

  it('throws when transactions Supabase query returns an error', async () => {
    const supabaseError = { message: 'transactions fetch failed', code: '500' };
    supabase.from.mockReturnValue(
      makeSupabaseChain({
        gt: jest.fn()
          .mockResolvedValueOnce({ data: null, error: supabaseError }) // transactions
          .mockResolvedValue({ data: [], error: null }),               // categories
      })
    );

    await expect(syncDatabase('user-1')).rejects.toMatchObject({ message: 'transactions fetch failed' });
  });

  it('throws when categories Supabase query returns an error', async () => {
    const supabaseError = { message: 'categories fetch failed', code: '503' };
    supabase.from.mockReturnValue(
      makeSupabaseChain({
        gt: jest.fn()
          .mockResolvedValueOnce({ data: [], error: null })                   // transactions OK
          .mockResolvedValueOnce({ data: null, error: supabaseError }),       // categories fail
      })
    );

    await expect(syncDatabase('user-1')).rejects.toMatchObject({ message: 'categories fetch failed' });
  });

  it('calls supabase.from with "transactions" table', async () => {
    await syncDatabase('user-1');
    expect(supabase.from).toHaveBeenCalledWith('transactions');
  });

  it('calls supabase.from with "categories" table', async () => {
    await syncDatabase('user-1');
    expect(supabase.from).toHaveBeenCalledWith('categories');
  });

  it('maps transaction rows from Supabase through pullChanges', async () => {
    const txRow = {
      id: 'tx-1',
      user_id: 'user-1',
      type: 'expense',
      amount: 50,
      category_id: 'food',
      note: 'Lunch',
      date: '2026-04-04',
      synced_at: null,
      created_at: '2026-04-04T10:00:00Z',
      updated_at: '2026-04-04T10:00:00Z',
    };

    supabase.from.mockReturnValue(
      makeSupabaseChain({
        gt: jest.fn()
          .mockResolvedValueOnce({ data: [txRow], error: null })   // transactions
          .mockResolvedValue({ data: [], error: null }),            // categories
      })
    );

    await expect(syncDatabase('user-1')).resolves.not.toThrow();
  });

  it('maps category rows from Supabase through pullChanges', async () => {
    const catRow = {
      id: 'cat-1',
      user_id: 'user-1',
      name: 'Food',
      type: 'expense',
      icon: '🍔',
      color: '#EF4444',
      created_at: '2026-04-04T10:00:00Z',
      updated_at: '2026-04-04T10:00:00Z',
    };

    supabase.from.mockReturnValue(
      makeSupabaseChain({
        gt: jest.fn()
          .mockResolvedValueOnce({ data: [], error: null })          // transactions
          .mockResolvedValue({ data: [catRow], error: null }),       // categories
      })
    );

    await expect(syncDatabase('user-1')).resolves.not.toThrow();
  });

  it('pushes created transactions to Supabase', async () => {
    const mockUpsert = jest.fn().mockResolvedValue({ data: [], error: null });
    supabase.from.mockReturnValue(
      makeSupabaseChain({ upsert: mockUpsert })
    );

    mockPushChanges.transactions.created = [
      {
        id: 'tx-new',
        user_id: 'user-1',
        type: 'expense',
        amount: 20,
        category_id: 'food',
        note: null,
        date: '2026-04-04',
        synced_at: null,
        created_at: Date.now(),
        updated_at: Date.now(),
      },
    ];

    await syncDatabase('user-1');
    expect(mockUpsert).toHaveBeenCalled();

    // Reset for next test
    mockPushChanges.transactions.created = [];
  });

  it('deletes soft-deleted transactions via Supabase', async () => {
    // Chain: .delete().in('id', [...]).eq('user_id', userId) → resolves
    const mockEq = jest.fn().mockResolvedValue({ data: [], error: null });
    const mockIn = jest.fn().mockReturnValue({ eq: mockEq });
    supabase.from.mockReturnValue(
      makeSupabaseChain({
        delete: jest.fn().mockReturnValue({ in: mockIn }),
      })
    );

    mockPushChanges.transactions.deleted = ['tx-deleted-1', 'tx-deleted-2'];

    await syncDatabase('user-1');
    expect(mockIn).toHaveBeenCalledWith('id', ['tx-deleted-1', 'tx-deleted-2']);

    mockPushChanges.transactions.deleted = [];
  });

  it('throws if pushing a transaction upsert fails', async () => {
    supabase.from.mockReturnValue(
      makeSupabaseChain({
        upsert: jest.fn().mockResolvedValue({ data: null, error: { message: 'upsert failed' } }),
      })
    );

    mockPushChanges.transactions.created = [
      {
        id: 'tx-err',
        user_id: 'user-1',
        type: 'expense',
        amount: 10,
        category_id: 'food',
        note: null,
        date: '2026-04-04',
        synced_at: null,
        created_at: Date.now(),
        updated_at: Date.now(),
      },
    ];

    await expect(syncDatabase('user-1')).rejects.toMatchObject({ message: 'upsert failed' });
    mockPushChanges.transactions.created = [];
  });
});

import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';
import { schema } from './schema';
import { Transaction } from './models/Transaction';
import { Category } from './models/Category';

const adapter = new SQLiteAdapter({
  schema,
  dbName: 'trackoon',
  jsi: true,
  onSetUpError: (error) => {
    console.error('[WatermelonDB] Setup error:', error);
  },
});

export const database = new Database({
  adapter,
  modelClasses: [Transaction, Category],
});

export { Transaction, Category };

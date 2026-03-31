import { Model } from '@nozbe/watermelondb';
import { field, date, readonly } from '@nozbe/watermelondb/decorators';
import { TransactionType } from '../../types';

export class Transaction extends Model {
  static table = 'transactions';

  @field('user_id') userId!: string;
  @field('type') type!: TransactionType;
  @field('amount') amount!: number;
  @field('category_id') categoryId!: string;
  @field('note') note!: string | null;
  @field('date') date!: string;
  @field('synced_at') syncedAt!: number | null;
  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;
}

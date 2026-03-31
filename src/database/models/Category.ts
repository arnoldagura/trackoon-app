import { Model } from '@nozbe/watermelondb';
import { field, readonly, date } from '@nozbe/watermelondb/decorators';
import { TransactionType } from '../../types';

export class Category extends Model {
  static table = 'categories';

  @field('user_id') userId!: string;
  @field('name') name!: string;
  @field('type') type!: TransactionType;
  @field('icon') icon!: string | null;
  @field('color') color!: string | null;
  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;
}

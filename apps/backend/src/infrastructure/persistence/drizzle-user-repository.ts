import { eq } from 'drizzle-orm';

import type { UserCondition } from '../../domain/user/condition/user-condition';
import { User } from '../../domain/user/entity/user';
import type { UserRepository } from '../../domain/user/repository/user-repository';
import { users } from '../model';
import { columnValues } from '../../support/repositories/column-values';
import { conditionWhere } from '../../support/repositories/condition-where';
import type { DrizzleTransactionRunner } from './drizzle-transaction-runner';

type Row = typeof users.$inferSelect;

const toEntity = (row: Row) => new User(row);

const whereOf = (condition: UserCondition) => conditionWhere(users, condition);

/** ユーザー（users）の DB のリポジトリ。 */
export class DrizzleUserRepository implements UserRepository {
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  private get db() {
    return this.transactions.executor();
  }

  async findById(condition: UserCondition): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(whereOf(condition)).limit(1);
    return row ? toEntity(row) : null;
  }

  async lockById(condition: UserCondition): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(whereOf(condition)).for('update');
    return row ? toEntity(row) : null;
  }

  async create(user: User): Promise<User> {
    const [result] = await this.db.insert(users).values(columnValues(users, user));
    return new User({ ...user, id: result.insertId });
  }

  async delete(user: User): Promise<void> {
    await this.db.delete(users).where(eq(users.id, user.requiredId));
  }
}

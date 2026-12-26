import { eq } from 'drizzle-orm';

import { User } from '../../domain/user/entity/user';
import type { UserRepository } from '../../domain/user/repository/user-repository';
import { users } from '../model';
import type { DrizzleTransactionRunner } from './database';

type Row = typeof users.$inferSelect;

const toEntity = (row: Row) => new User({ id: row.id, createdAt: row.createdAt, updatedAt: row.updatedAt });

/** ユーザー（users）の DB のリポジトリ。 */
export class DrizzleUserRepository implements UserRepository {
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  private get db() {
    return this.transactions.executor();
  }

  async findById(id: number): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return row ? toEntity(row) : null;
  }

  async lockById(id: number): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(eq(users.id, id)).for('update');
    return row ? toEntity(row) : null;
  }

  async create(user: User): Promise<User> {
    const [result] = await this.db.insert(users).values({ createdAt: user.createdAt, updatedAt: user.updatedAt });
    return new User({ ...user, id: result.insertId });
  }

  async delete(id: number): Promise<void> {
    await this.db.delete(users).where(eq(users.id, id));
  }
}

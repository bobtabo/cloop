/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { eq } from 'drizzle-orm';

import type { UserCondition } from '../../domain/user/condition/user-condition';
import { User } from '../../domain/user/entity/user';
import type { UserRepository } from '../../domain/user/repository/user-repository';
import { users } from '../model';
import { columnValues } from '../../support/repositories/column-values';
import { conditionWhere } from '../../support/repositories/condition-where';
import type { DrizzleTransactionRunner } from './drizzle-transaction-runner';

type Row = typeof users.$inferSelect;

/**
 * 行をエンティティにします。
 *
 * @param row - users の行
 * @returns ユーザーのエンティティ
 */
const toEntity = (row: Row) => new User(row);

/**
 * Condition の項目で絞る条件を作ります。
 *
 * @param condition - 検索条件
 * @returns WHERE の条件
 */
const whereOf = (condition: UserCondition) => conditionWhere(users, condition);

/**
 * ユーザー（users）の DB の Repository クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleUserRepository implements UserRepository {
  /**
   * コンストラクタです。
   *
   * @param transactions - トランザクションの実行
   */
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  /**
   * いまのクエリの投げ先を返します（トランザクションの中なら同じトランザクション）。
   *
   * @returns クエリの投げ先
   */
  private get db() {
    return this.transactions.executor();
  }

  /**
   * {@inheritDoc UserRepository.findById}
   */
  async findById(condition: UserCondition): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(whereOf(condition)).limit(1);
    return row ? toEntity(row) : null;
  }

  /**
   * {@inheritDoc UserRepository.lockById}
   */
  async lockById(condition: UserCondition): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(whereOf(condition)).for('update');
    return row ? toEntity(row) : null;
  }

  /**
   * {@inheritDoc UserRepository.create}
   */
  async create(user: User): Promise<User> {
    const [result] = await this.db.insert(users).values(columnValues(users, user));
    return new User({ ...user, id: result.insertId });
  }

  /**
   * {@inheritDoc UserRepository.delete}
   */
  async delete(user: User): Promise<void> {
    await this.db.delete(users).where(eq(users.id, user.requiredId));
  }
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { and, count, desc, eq, exists, like, or, sql } from 'drizzle-orm';

import type { UserCondition } from '../../../domain/user/condition/user-condition';
import { User, type UserFields } from '../../../domain/user/entity/user';
import type { UserRepository } from '../../../domain/user/repository/user-repository';
import { userProviders, users } from '../../model';
import { columnValues } from '../column-values';
import { conditionWhere, hasColumnConditions } from '../condition-where';
import type { DrizzleTransactionRunner } from '../drizzle-transaction-runner';

type Row = typeof users.$inferSelect;

/**
 * 行からエンティティを作ります（利用状態の列は、区分値の値だけを書き込む）。
 *
 * @param row - users の行
 * @returns ユーザーのエンティティ
 */
const toEntity = (row: Row) => new User(row as UserFields);

/**
 * LIKE の特殊文字（`%`・`_`・`\`）を、文字そのものとして探すように逃がします。
 *
 * @param value - 探す文字列
 * @returns 逃がした文字列
 */
const escapeLike = (value: string): string => value.replace(/[\\%_]/g, (char) => `\\${char}`);

/**
 * キーワードの WHERE を返します（ユーザー ID（数字だけのとき）と、連携のメールアドレスの部分一致）。
 *
 * @param keyword - キーワード
 * @returns WHERE の式
 */
const keywordWhere = (keyword: string) => {
  const email = exists(
    sql`(select 1 from ${userProviders} where ${and(
      eq(userProviders.userId, users.id),
      like(userProviders.email, `%${escapeLike(keyword)}%`),
    )})`,
  );
  return /^[1-9][0-9]{0,15}$/.test(keyword) ? or(eq(users.id, Number(keyword)), email) : email;
};

/**
 * 条件の WHERE を返します（条件が無ければ undefined）。
 *
 * @param condition - 検索条件
 * @returns WHERE の式
 */
const whereOf = (condition: UserCondition) =>
  and(
    hasColumnConditions(users, condition) ? conditionWhere(users, condition) : undefined,
    condition.keyword === null || condition.keyword === '' ? undefined : keywordWhere(condition.keyword),
  );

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
   * {@inheritDoc UserRepository.findByCondition}
   */
  async findByCondition(condition: UserCondition): Promise<User[]> {
    const query = this.db.select().from(users).where(whereOf(condition)).orderBy(desc(users.createdAt), desc(users.id));
    const rows =
      condition.limit === null
        ? await query
        : await query.limit(condition.limit).offset((Math.max(condition.page ?? 1, 1) - 1) * condition.limit);
    return rows.map(toEntity);
  }

  /**
   * {@inheritDoc UserRepository.countByCondition}
   */
  async countByCondition(condition: UserCondition): Promise<number> {
    const [row] = await this.db.select({ total: count() }).from(users).where(whereOf(condition));
    return row?.total ?? 0;
  }

  /**
   * {@inheritDoc UserRepository.create}
   */
  async create(user: User): Promise<User> {
    const [result] = await this.db.insert(users).values(columnValues(users, user));
    return new User({ ...user, id: result.insertId });
  }

  /**
   * {@inheritDoc UserRepository.update}
   */
  async update(user: User): Promise<void> {
    // 登録日時は変えない
    await this.db
      .update(users)
      .set(columnValues(users, user, ['id', 'createdAt']))
      .where(eq(users.id, user.requiredId));
  }

  /**
   * {@inheritDoc UserRepository.delete}
   */
  async delete(user: User): Promise<void> {
    await this.db.delete(users).where(eq(users.id, user.requiredId));
  }
}

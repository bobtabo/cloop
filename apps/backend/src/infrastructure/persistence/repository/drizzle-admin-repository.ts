/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { asc, eq } from 'drizzle-orm';

import type { AdminCondition } from '../../../domain/admin/condition/admin-condition';
import { Admin } from '../../../domain/admin/entity/admin';
import type { AdminRepository } from '../../../domain/admin/repository/admin-repository';
import { admins } from '../../model';
import { columnValues } from '../column-values';
import { conditionWhere } from '../condition-where';
import type { DrizzleTransactionRunner } from '../drizzle-transaction-runner';

/**
 * 管理者（admins）の DB の Repository クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleAdminRepository implements AdminRepository {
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
   * {@inheritDoc AdminRepository.findById}
   */
  async findById(condition: AdminCondition): Promise<Admin | null> {
    const [row] = await this.db.select().from(admins).where(conditionWhere(admins, condition)).limit(1);
    return row ? new Admin(row) : null;
  }

  /**
   * {@inheritDoc AdminRepository.findByCondition}
   */
  async findByCondition(condition: AdminCondition): Promise<Admin[]> {
    const rows = await this.db
      .select()
      .from(admins)
      .where(conditionWhere(admins, condition))
      .orderBy(asc(admins.createdAt), asc(admins.id));
    return rows.map((row) => new Admin(row));
  }

  /**
   * {@inheritDoc AdminRepository.update}
   */
  async update(admin: Admin): Promise<void> {
    await this.db
      .update(admins)
      // メールアドレスと登録日時は、ログインでは変えない
      .set(columnValues(admins, admin, ['id', 'email', 'createdAt']))
      .where(eq(admins.id, admin.requiredId));
  }
}

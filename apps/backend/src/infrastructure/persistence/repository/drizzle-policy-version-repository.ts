/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { and, desc, eq, isNotNull, lte } from 'drizzle-orm';

import type { PolicyVersionCondition } from '../../../domain/policy/condition/policy-version-condition';
import { PolicyVersion, type PolicyVersionFields } from '../../../domain/policy/entity/policy-version';
import type { PolicyVersionRepository } from '../../../domain/policy/repository/policy-version-repository';
import { policyVersions } from '../../model';
import { columnValues } from '../column-values';
import { conditionWhere, hasColumnConditions } from '../condition-where';
import type { DrizzleTransactionRunner } from '../drizzle-transaction-runner';
import { updateWithVersion } from '../optimistic-lock';

/**
 * 条件の WHERE を返します（条件が無ければ undefined）。
 *
 * @param condition - 検索条件
 * @returns WHERE の式
 */
const whereOf = (condition: PolicyVersionCondition) =>
  and(
    hasColumnConditions(policyVersions, condition) ? conditionWhere(policyVersions, condition) : undefined,
    condition.effectiveBy === null
      ? undefined
      : and(isNotNull(policyVersions.effectiveOn), lte(policyVersions.effectiveOn, condition.effectiveBy)),
  );

/**
 * 利用規約・プライバシーポリシーの版（policy_versions）の Drizzle の Repository クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzlePolicyVersionRepository implements PolicyVersionRepository {
  /**
   * コンストラクタです。
   *
   * @param transactions - トランザクション
   */
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  /**
   * いまのトランザクションの実行者を返します。
   *
   * @returns 実行者
   */
  private get db() {
    return this.transactions.executor();
  }

  /** {@inheritDoc PolicyVersionRepository.findByCondition} */
  async findByCondition(condition: PolicyVersionCondition): Promise<PolicyVersion[]> {
    const query = this.db.select().from(policyVersions).where(whereOf(condition)).orderBy(desc(policyVersions.number));
    const rows = condition.forUpdate ? await query.for('update') : await query;
    return rows.map(
      (row) =>
        new PolicyVersion({
          ...row,
          kind: row.kind as PolicyVersionFields['kind'],
          body: row.body as PolicyVersionFields['body'],
        }),
    );
  }

  /** {@inheritDoc PolicyVersionRepository.create} */
  async create(policyVersion: PolicyVersion): Promise<PolicyVersion> {
    const [result] = await this.db.insert(policyVersions).values(columnValues(policyVersions, policyVersion));
    return new PolicyVersion({ ...policyVersion, id: result.insertId });
  }

  /** {@inheritDoc PolicyVersionRepository.update} */
  async update(policyVersion: PolicyVersion, version: number): Promise<void> {
    // 種類・番号・作った人・日時は変えない、version・updatedAt は updateWithVersion が入れる
    await updateWithVersion(this.db, policyVersions, {
      where: eq(policyVersions.id, policyVersion.requiredId),
      version,
      set: columnValues(policyVersions, policyVersion, [
        'id',
        'kind',
        'number',
        'createdStaffId',
        'createdAt',
        'version',
        'updatedAt',
      ]),
    });
  }
}

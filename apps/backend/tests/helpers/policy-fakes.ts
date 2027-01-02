/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { PolicyVersionCondition } from '../../src/domain/policy/condition/policy-version-condition';
import { PolicyVersion } from '../../src/domain/policy/entity/policy-version';
import type { PolicyVersionRepository } from '../../src/domain/policy/repository/policy-version-repository';
import { ConflictError } from '../../src/errors/conflict-error';
import { NotFoundError } from '../../src/errors/not-found-error';

// 利用規約・プライバシーポリシーの版をメモリに持つ偽物
export class MemoryPolicyVersionRepository implements PolicyVersionRepository {
  readonly rows: PolicyVersion[] = [];

  findByCondition(condition: PolicyVersionCondition): Promise<PolicyVersion[]> {
    const effectiveBy = condition.effectiveBy;
    return Promise.resolve(
      this.rows
        .filter((row) => condition.kind === null || row.kind === condition.kind)
        .filter((row) => condition.number === null || row.number === condition.number)
        .filter((row) => effectiveBy === null || (row.effectiveOn !== null && row.effectiveOn <= effectiveBy))
        .sort((a, b) => b.number - a.number)
        .map((row) => new PolicyVersion({ ...row })),
    );
  }

  create(policyVersion: PolicyVersion): Promise<PolicyVersion> {
    if (this.rows.some((row) => row.kind === policyVersion.kind && row.number === policyVersion.number)) {
      return Promise.reject(new Error('版の番号が重なっています'));
    }
    const created = new PolicyVersion({ ...policyVersion, id: this.rows.length + 1 });
    this.rows.push(created);
    return Promise.resolve(new PolicyVersion({ ...created }));
  }

  update(policyVersion: PolicyVersion, version: number): Promise<void> {
    const index = this.rows.findIndex((row) => row.id === policyVersion.id);
    if (index < 0) return Promise.reject(new NotFoundError());
    if (this.rows[index]!.version !== version) return Promise.reject(new ConflictError('version_conflict'));
    this.rows[index] = new PolicyVersion({ ...policyVersion, version: version + 1 });
    return Promise.resolve();
  }
}

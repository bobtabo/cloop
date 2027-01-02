/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { Staff } from '../../../../src/domain/admin/entity/staff';
import { PolicyVersionCondition } from '../../../../src/domain/policy/condition/policy-version-condition';
import { PolicyVersion } from '../../../../src/domain/policy/entity/policy-version';
import { DrizzleTransactionRunner } from '../../../../src/infrastructure/persistence/drizzle-transaction-runner';
import { DrizzlePolicyVersionRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-policy-version-repository';
import { DrizzleStaffRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-staff-repository';
import { connectTestDatabase, truncateAll } from '../../../integration/integration-helpers';

const database = connectTestDatabase();
const transactions = new DrizzleTransactionRunner(database.db);
const staffs = new DrizzleStaffRepository(transactions);
const policyVersions = new DrizzlePolicyVersionRepository(transactions);

afterAll(() => database.close());
beforeEach(() => truncateAll(database.pool));

const at = (hour: number) => new Date(Date.UTC(2026, 11, 26, hour));
const body = { type: 'doc' as const, content: [{ type: 'paragraph', content: [{ type: 'text', text: '第 1 条' }] }] };

describe('利用規約・プライバシーポリシーの版のリポジトリ（policy_versions）', () => {
  it('種類で絞って番号の大きい順に返し、公開と適用開始日での絞り込みができる', async () => {
    const staff = await staffs.create(
      Staff.register(
        { googleUserId: 'google-adm', email: 'adm@example.test', name: null, avatarUrl: null },
        'adm@example.test',
        at(0),
      ),
    );
    const first = await policyVersions.create(
      PolicyVersion.draft('terms', 1, { summary: '初版', body }, staff.requiredId, at(1)),
    );
    first.publish('2026-12-27', staff.requiredId, 0, at(2));
    await policyVersions.update(first, 0);
    const second = await policyVersions.create(
      PolicyVersion.draft('terms', 2, { summary: '改定', body }, staff.requiredId, at(3)),
    );
    await policyVersions.create(PolicyVersion.draft('privacy', 1, { summary: '初版', body }, staff.requiredId, at(3)));

    const terms = await transactions.run(() =>
      policyVersions.findByCondition(new PolicyVersionCondition({ kind: 'terms', forUpdate: true })),
    );
    expect(terms.map((row) => [row.number, row.effectiveOn])).toEqual([
      [2, null],
      [1, '2026-12-27'],
    ]);
    expect(terms[1]).toMatchObject({ publishedStaffId: staff.requiredId, version: 1, body, createdAt: at(1) });
    const effective = await policyVersions.findByCondition(
      new PolicyVersionCondition({ kind: 'terms', effectiveBy: '2026-12-27' }),
    );
    expect(effective.map((row) => row.number)).toEqual([1]);
    expect(
      await policyVersions.findByCondition(new PolicyVersionCondition({ kind: 'terms', effectiveBy: '2026-12-26' })),
    ).toEqual([]);
    await expect(policyVersions.update(second, 5)).rejects.toMatchObject({ code: 'version_conflict' });
    await expect(
      policyVersions.create(PolicyVersion.draft('terms', 2, { summary: '重なり', body }, staff.requiredId, at(4))),
    ).rejects.toThrow();
  });
});

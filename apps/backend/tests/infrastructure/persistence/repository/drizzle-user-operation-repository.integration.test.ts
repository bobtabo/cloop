/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { Staff } from '../../../../src/domain/admin/entity/staff';
import { UserCondition } from '../../../../src/domain/user/condition/user-condition';
import { UserOperationCondition } from '../../../../src/domain/user/condition/user-operation-condition';
import { User } from '../../../../src/domain/user/entity/user';
import { UserOperation } from '../../../../src/domain/user/entity/user-operation';
import { DrizzleTransactionRunner } from '../../../../src/infrastructure/persistence/drizzle-transaction-runner';
import { DrizzleStaffRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-staff-repository';
import { DrizzleUserOperationRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-user-operation-repository';
import { DrizzleUserRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-user-repository';
import { connectTestDatabase, truncateAll } from '../../../integration/integration-helpers';

const database = connectTestDatabase();
const transactions = new DrizzleTransactionRunner(database.db);
const users = new DrizzleUserRepository(transactions);
const staffs = new DrizzleStaffRepository(transactions);
const operations = new DrizzleUserOperationRepository(transactions);

afterAll(() => database.close());
beforeEach(() => truncateAll(database.pool));

const now = new Date('2026-12-26T10:00:00+09:00');
const later = new Date('2026-12-27T10:00:00+09:00');

describe('利用者への操作の記録のリポジトリ（user_operations）', () => {
  it('記録し、利用者・操作で絞って新しい順にページで返し、退会すると一緒に消える', async () => {
    const userId = (await users.create(User.create(now))).requiredId;
    const staff = await staffs.create(
      Staff.register(
        { googleUserId: 'google-ope', email: 'ope@example.test', name: '運用 花子', avatarUrl: null },
        'ope@example.test',
        now,
      ),
    );
    await operations.create(UserOperation.record(userId, 'suspended', staff.requiredId, now, '規約違反'));
    await operations.create(UserOperation.record(userId, 'unsuspended', staff.requiredId, later));
    const all = await operations.findByCondition(new UserOperationCondition({ userId }));
    expect(all.map((row) => [row.operation, row.reason])).toEqual([
      ['unsuspended', null],
      ['suspended', '規約違反'],
    ]);
    const [suspended] = await operations.findByCondition(
      new UserOperationCondition({ userId, operation: 'suspended', limit: 1 }),
    );
    expect(suspended?.operatedAt).toEqual(now);
    expect(await operations.countByCondition(new UserOperationCondition({ userId, limit: 1 }))).toBe(2);
    await users.delete((await users.findById(new UserCondition({ id: userId })))!);
    expect(await operations.countByCondition(new UserOperationCondition({ userId }))).toBe(0);
  });
});

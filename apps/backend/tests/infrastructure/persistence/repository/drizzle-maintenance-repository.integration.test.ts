/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { Staff } from '../../../../src/domain/admin/entity/staff';
import { MaintenanceCondition } from '../../../../src/domain/maintenance/condition/maintenance-condition';
import { Maintenance } from '../../../../src/domain/maintenance/entity/maintenance';
import { DrizzleTransactionRunner } from '../../../../src/infrastructure/persistence/drizzle-transaction-runner';
import { DrizzleMaintenanceRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-maintenance-repository';
import { DrizzleStaffRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-staff-repository';
import { connectTestDatabase, truncateAll } from '../../../integration/integration-helpers';

const database = connectTestDatabase();
const transactions = new DrizzleTransactionRunner(database.db);
const staffs = new DrizzleStaffRepository(transactions);
const maintenances = new DrizzleMaintenanceRepository(transactions);

afterAll(() => database.close());
beforeEach(() => truncateAll(database.pool));

const at = (hour: number) => new Date(Date.UTC(2026, 11, 26, hour));

describe('メンテナンスのリポジトリ（maintenances）', () => {
  it('登録し、メンテナンス中・終わっていないもので絞り、開始の新しい順にページで返す', async () => {
    const staff = await staffs.create(
      Staff.register(
        { googleUserId: 'google-adm', email: 'adm@example.test', name: null, avatarUrl: null },
        'adm@example.test',
        at(0),
      ),
    );
    const schedule = (start: number, end: number | null) =>
      maintenances.create(
        Maintenance.schedule(at(start), end === null ? null : at(end), `m${start}`, staff.requiredId, at(0)),
      );
    const past = await schedule(1, 2);
    const running = await schedule(3, null);
    const cancelled = await schedule(5, 6);
    const future = await schedule(7, 8);
    cancelled.cancel(at(3));
    await maintenances.update(cancelled);
    const finished = await schedule(9, null);
    finished.finish(at(9));
    await maintenances.update(finished);

    const runningNow = await maintenances.findByCondition(new MaintenanceCondition({ runningAt: at(4) }));
    expect(runningNow.map((row) => row.id)).toEqual([running.id]);
    const open = await maintenances.findByCondition(new MaintenanceCondition({ openAt: at(4), forUpdate: true }));
    expect(open.map((row) => row.id)).toEqual([future.id, running.id]);
    const page = await maintenances.findByCondition(new MaintenanceCondition({ limit: 2, page: 2 }));
    expect(page.map((row) => row.id)).toEqual([cancelled.id, running.id]);
    expect(await maintenances.countByCondition(new MaintenanceCondition({ limit: 2 }))).toBe(5);
    const locked = await transactions.run(() => maintenances.lockById(new MaintenanceCondition({ id: past.id })));
    expect(locked?.statusAt(at(4))).toBe('finished');
    expect(locked?.createdStaffId).toBe(staff.requiredId);
  });
});

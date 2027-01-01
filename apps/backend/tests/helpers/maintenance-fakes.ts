/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { MaintenanceCondition } from '../../src/domain/maintenance/condition/maintenance-condition';
import { Maintenance } from '../../src/domain/maintenance/entity/maintenance';
import type { MaintenanceRepository } from '../../src/domain/maintenance/repository/maintenance-repository';

// メンテナンスをメモリに持つ偽物（状態の絞り込みはエンティティの判定を使う）
export class MemoryMaintenanceRepository implements MaintenanceRepository {
  readonly rows: Maintenance[] = [];

  private matches(condition: MaintenanceCondition): Maintenance[] {
    return this.rows
      .filter((row) => condition.id === null || row.id === condition.id)
      .filter((row) => condition.openAt === null || ['scheduled', 'running'].includes(row.statusAt(condition.openAt)))
      .filter((row) => condition.runningAt === null || row.statusAt(condition.runningAt) === 'running')
      .sort((a, b) => b.startAt.getTime() - a.startAt.getTime() || (b.id ?? 0) - (a.id ?? 0))
      .map((row) => new Maintenance({ ...row }));
  }

  lockById(condition: MaintenanceCondition): Promise<Maintenance | null> {
    return Promise.resolve(this.matches(condition)[0] ?? null);
  }

  findByCondition(condition: MaintenanceCondition): Promise<Maintenance[]> {
    const rows = this.matches(condition);
    if (condition.limit === null) return Promise.resolve(rows);
    const start = ((condition.page ?? 1) - 1) * condition.limit;
    return Promise.resolve(rows.slice(start, start + condition.limit));
  }

  countByCondition(condition: MaintenanceCondition): Promise<number> {
    return Promise.resolve(this.matches(condition).length);
  }

  create(maintenance: Maintenance): Promise<Maintenance> {
    const created = new Maintenance({ ...maintenance, id: this.rows.length + 1 });
    this.rows.push(created);
    return Promise.resolve(new Maintenance({ ...created }));
  }

  update(maintenance: Maintenance): Promise<void> {
    const index = this.rows.findIndex((row) => row.id === maintenance.id);
    this.rows[index] = new Maintenance({ ...maintenance });
    return Promise.resolve();
  }
}

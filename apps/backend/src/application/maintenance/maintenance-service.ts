/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { StaffCondition } from '../../domain/admin/condition/staff-condition';
import type { StaffRepository } from '../../domain/admin/repository/staff-repository';
import { MaintenanceCondition } from '../../domain/maintenance/condition/maintenance-condition';
import type { Maintenance } from '../../domain/maintenance/entity/maintenance';
import type { MaintenanceRepository } from '../../domain/maintenance/repository/maintenance-repository';
import { MaintenanceVo } from '../../domain/maintenance/valueobject/maintenance-vo';
import { ConflictError } from '../../errors/conflict-error';
import { NotFoundError } from '../../errors/not-found-error';
import type { Logger } from '../../support/logging/logger';

/** メンテナンスの Service の依存。 */
export type MaintenanceServiceDeps = {
  maintenances: MaintenanceRepository;
  /** 開始・予約した管理サイトのアカウント（名前を出す）。 */
  accounts: StaffRepository;
  now: () => Date;
  logger: Logger;
};

/**
 * メンテナンス（予約・開始・解除・取り消しと、メンテナンス中かの確認）の Service クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MaintenanceService {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存
   */
  constructor(private readonly deps: MaintenanceServiceDeps) {}

  /**
   * 現在の日時を返します。
   *
   * @returns 現在の日時
   */
  now(): Date {
    return this.deps.now();
  }

  /**
   * ロガーを返します。
   *
   * @returns ロガー
   */
  get logger(): Logger {
    return this.deps.logger;
  }

  /**
   * 日時にメンテナンス中のものを返します。
   *
   * @param at - 日時
   * @returns メンテナンス中のもの（無ければ null）
   */
  async findRunning(at: Date): Promise<Maintenance | null> {
    const [running] = await this.deps.maintenances.findByCondition(
      new MaintenanceCondition({ runningAt: at, limit: 1 }),
    );
    return running ?? null;
  }

  /**
   * 条件に合うメンテナンスの 1 ページと全件数を返します。
   *
   * @param condition - 検索条件（`limit`・`page` を含む）
   * @returns そのページのメンテナンスと全件数
   */
  async list(condition: MaintenanceCondition): Promise<{ maintenances: Maintenance[]; total: number }> {
    const [maintenances, total] = await Promise.all([
      this.deps.maintenances.findByCondition(condition),
      this.deps.maintenances.countByCondition(condition),
    ]);
    return { maintenances, total };
  }

  /**
   * メンテナンスの行をロックして返します（トランザクションの中で呼びます）。
   *
   * @param id - メンテナンスの ID
   * @returns メンテナンス
   * @throws NotFoundError メンテナンスが無いとき
   */
  async lockById(id: number): Promise<Maintenance> {
    const maintenance = await this.deps.maintenances.lockById(new MaintenanceCondition({ id }));
    if (maintenance === null) throw new NotFoundError();
    return maintenance;
  }

  /**
   * 期間がほかのメンテナンスと重ならないことを確かめてから、登録します（トランザクションの中で呼びます）。
   * 終わっていないメンテナンスの行をロックし、同時に 2 つを登録しても重ならないようにします。
   *
   * @param maintenance - 登録するメンテナンス
   * @returns ID の入ったメンテナンス
   * @throws ConflictError 期間が重なるとき（maintenance_overlap）
   */
  async create(maintenance: Maintenance): Promise<Maintenance> {
    const open = await this.deps.maintenances.findByCondition(
      new MaintenanceCondition({ openAt: this.now(), forUpdate: true }),
    );
    if (open.some((other) => other.overlaps(maintenance.startAt, maintenance.endAt))) {
      throw new ConflictError('maintenance_overlap');
    }
    return this.deps.maintenances.create(maintenance);
  }

  /**
   * メンテナンスを保存します（解除・取り消し）。
   *
   * @param maintenance - メンテナンス
   */
  save(maintenance: Maintenance): Promise<void> {
    return this.deps.maintenances.update(maintenance);
  }

  /**
   * 管理サイトに出す値オブジェクトを作ります（開始・予約した人の名前つき）。
   *
   * @param maintenances - メンテナンス
   * @param now - 現在の日時
   * @returns 値オブジェクトの一覧
   */
  async toVos(maintenances: readonly Maintenance[], now: Date): Promise<MaintenanceVo[]> {
    if (maintenances.length === 0) return [];
    const ids = [...new Set(maintenances.map((maintenance) => maintenance.createdStaffId))];
    const accounts = await this.deps.accounts.findByCondition(new StaffCondition({ ids }));
    const names = new Map(accounts.map((account) => [account.requiredId, account.displayName]));
    return maintenances.map((maintenance) =>
      MaintenanceVo.of(maintenance, now, names.get(maintenance.createdStaffId) ?? ''),
    );
  }
}

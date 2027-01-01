/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { MaintenanceVo } from '../../domain/maintenance/valueobject/maintenance-vo';
import { ConflictError } from '../../errors/conflict-error';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from '../admin/admin-service';
import type { MaintenanceService } from './maintenance-service';
import type { MaintenanceTargetDto } from './dto/maintenance-target-dto';

/**
 * 開始前のメンテナンスの予約を取り消す UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MaintenanceCancel {
  /**
   * コンストラクタです。
   *
   * @param admin - 管理サイトのアカウントの Service（権限の確認）
   * @param service - メンテナンスの Service
   * @param transactions - トランザクションの実行
   */
  constructor(
    private readonly admin: AdminService,
    private readonly service: MaintenanceService,
    private readonly transactions: TransactionRunner,
  ) {}

  /**
   * 開始前の予約を取り消します（履歴には残す）。
   *
   * @param dto - 入力の DTO
   * @returns 取り消したメンテナンス
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Administrator でないとき
   * @throws NotFoundError メンテナンスが無いとき
   * @throws ConflictError 開始前でないとき（invalid_status）
   */
  async execute(dto: MaintenanceTargetDto): Promise<MaintenanceVo> {
    const operator = await this.admin.requireRole(dto.accountId, 'administrator');
    const now = this.service.now();
    const maintenance = await this.transactions.run(async () => {
      const target = await this.service.lockById(dto.id);
      if (target.statusAt(now) !== 'scheduled') throw new ConflictError('invalid_status');
      target.cancel(now);
      await this.service.save(target);
      return target;
    });
    this.service.logger.info('maintenance_cancelled', {
      maintenance_id: maintenance.requiredId,
      operator_id: operator.requiredId,
    });
    const [vo] = await this.service.toVos([maintenance], now);
    return vo!;
  }
}

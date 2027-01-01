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
 * メンテナンス中のメンテナンスを、すぐに解除する UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MaintenanceFinish {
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
   * メンテナンス中のメンテナンスを、すぐに終わらせます。
   *
   * @param dto - 入力の DTO
   * @returns 解除したメンテナンス
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Administrator でないとき
   * @throws NotFoundError メンテナンスが無いとき
   * @throws ConflictError メンテナンス中でないとき（invalid_status）
   */
  async execute(dto: MaintenanceTargetDto): Promise<MaintenanceVo> {
    const operator = await this.admin.requireRole(dto.accountId, 'administrator');
    const now = this.service.now();
    const maintenance = await this.transactions.run(async () => {
      const target = await this.service.lockById(dto.id);
      if (target.statusAt(now) !== 'running') throw new ConflictError('invalid_status');
      target.finish(now);
      await this.service.save(target);
      return target;
    });
    this.service.logger.info('maintenance_finished', {
      maintenance_id: maintenance.requiredId,
      operator_id: operator.requiredId,
    });
    const [vo] = await this.service.toVos([maintenance], now);
    return vo!;
  }
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Maintenance } from '../../domain/maintenance/entity/maintenance';
import type { MaintenanceVo } from '../../domain/maintenance/valueobject/maintenance-vo';
import { ValidationError } from '../../errors/validation-error';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from '../admin/admin-service';
import type { MaintenanceService } from './maintenance-service';
import type { MaintenanceAddDto } from './dto/maintenance-add-dto';

/**
 * メンテナンスを開始・予約する UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MaintenanceAdd {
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
   * 開始日時が無ければすぐに開始し、あればその日時からのメンテナンスを予約します。
   *
   * @param dto - 入力の DTO
   * @returns 開始・予約したメンテナンス
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Administrator でないとき
   * @throws ValidationError 開始日時が過去・終了の予定の日時が開始日時より後でないとき（out_of_range）
   * @throws ConflictError 期間がほかのメンテナンスと重なるとき（maintenance_overlap）
   */
  async execute(dto: MaintenanceAddDto): Promise<MaintenanceVo> {
    const operator = await this.admin.requireRole(dto.accountId, 'administrator');
    const now = this.service.now();
    const startAt = dto.startAt === null ? now : new Date(dto.startAt);
    const endAt = dto.endAt === null ? null : new Date(dto.endAt);
    if (startAt.getTime() < now.getTime()) throw new ValidationError([{ field: 'start_at', code: 'out_of_range' }]);
    if (endAt !== null && endAt.getTime() <= startAt.getTime()) {
      throw new ValidationError([{ field: 'end_at', code: 'out_of_range' }]);
    }
    const created = await this.transactions.run(() =>
      this.service.create(Maintenance.schedule(startAt, endAt, dto.message, operator.requiredId, now)),
    );
    this.service.logger.info('maintenance_scheduled', {
      maintenance_id: created.requiredId,
      operator_id: operator.requiredId,
    });
    const [vo] = await this.service.toVos([created], now);
    return vo!;
  }
}

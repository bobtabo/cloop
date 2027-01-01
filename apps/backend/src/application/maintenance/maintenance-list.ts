/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { MaintenanceCondition } from '../../domain/maintenance/condition/maintenance-condition';
import { MaintenanceListVo } from '../../domain/maintenance/valueobject/maintenance-list-vo';
import type { AdminService } from '../admin/admin-service';
import type { MaintenanceListDto } from './dto/maintenance-list-dto';
import type { MaintenanceService } from './maintenance-service';

/**
 * メンテナンスの一覧（予約と履歴）の UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MaintenanceList {
  /**
   * コンストラクタです。
   *
   * @param admin - 管理サイトのアカウントの Service（権限の確認）
   * @param service - メンテナンスの Service
   */
  constructor(
    private readonly admin: AdminService,
    private readonly service: MaintenanceService,
  ) {}

  /**
   * メンテナンスの 1 ページ（開始の新しい順）と、いまメンテナンス中のものを返します。
   *
   * @param dto - 入力の DTO
   * @returns メンテナンスの一覧の 1 ページ
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Administrator でないとき
   */
  async execute(dto: MaintenanceListDto): Promise<MaintenanceListVo> {
    await this.admin.requireRole(dto.accountId, 'administrator');
    const now = this.service.now();
    const [{ maintenances, total }, running] = await Promise.all([
      this.service.list(new MaintenanceCondition({ limit: dto.limit, page: dto.page })),
      this.service.findRunning(now),
    ]);
    const [vos, runningVos] = await Promise.all([
      this.service.toVos(maintenances, now),
      this.service.toVos(running === null ? [] : [running], now),
    ]);
    return new MaintenanceListVo({
      running: runningVos[0] ?? null,
      maintenances: vos,
      total,
      page: dto.page,
      limit: dto.limit,
    });
  }
}

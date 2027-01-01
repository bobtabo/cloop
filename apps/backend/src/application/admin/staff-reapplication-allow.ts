/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Staff } from '../../domain/admin/entity/staff';
import { ConflictError } from '../../errors/conflict-error';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from './admin-service';
import type { StaffReapplicationAllowDto } from './dto/staff-reapplication-allow-dto';

/**
 * 拒否したアカウントに、再申請を許可する UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffReapplicationAllow {
  /**
   * コンストラクタです。
   *
   * @param service - 管理サイトのアカウントの Service
   * @param transactions - トランザクションの実行
   */
  constructor(
    private readonly service: AdminService,
    private readonly transactions: TransactionRunner,
  ) {}

  /**
   * 拒否したアカウントに再申請を許可し、操作の記録を残します。
   * 利用状態は変えず、本人が次にログインしたときに利用申請中に戻します。
   *
   * @param dto - 入力の DTO
   * @returns 許可したあとのアカウント
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Administrator でないとき
   * @throws NotFoundError アカウントが無い・削除したとき
   * @throws ConflictError 拒否でない・もう許可したとき（invalid_status）
   */
  async execute(dto: StaffReapplicationAllowDto): Promise<Staff> {
    return this.transactions.run(async () => {
      const operator = await this.service.requireRole(dto.accountId, 'administrator');
      const target = await this.service.lockTarget(dto.id, operator);
      if (target.status !== 'rejected' || target.reapplyAllowed) throw new ConflictError('invalid_status');
      const now = this.service.now();
      target.allowReapply(now);
      await this.service.save(target);
      await this.service.recordOperation(target, 'reapply_allowed', operator, 'admin_site', now);
      return target;
    });
  }
}

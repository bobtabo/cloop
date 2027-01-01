/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AdminUserVo } from '../../domain/user/valueobject/admin-user-vo';
import { ConflictError } from '../../errors/conflict-error';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from '../admin/admin-service';
import type { AdminUserService } from './admin-user-service';
import type { AdminUserTargetDto } from './dto/admin-user-target-dto';

/**
 * 利用者の利用停止を解除する UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminUserUnsuspend {
  /**
   * コンストラクタです。
   *
   * @param admin - 管理サイトのアカウントの Service（権限の確認）
   * @param service - 管理サイトのユーザー管理の Service
   * @param transactions - トランザクションの実行
   */
  constructor(
    private readonly admin: AdminService,
    private readonly service: AdminUserService,
    private readonly transactions: TransactionRunner,
  ) {}

  /**
   * 利用停止を解除し、記録します。
   *
   * @param dto - 入力の DTO
   * @returns 解除したあとの利用者の詳細
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Operator 以上でないとき
   * @throws NotFoundError 利用者がいないとき
   * @throws ConflictError 利用停止中でないとき（invalid_status）
   */
  async execute(dto: AdminUserTargetDto): Promise<AdminUserVo> {
    const operator = await this.admin.requireRole(dto.accountId, 'operator');
    const user = await this.transactions.run(async () => {
      const target = await this.service.lockUser(dto.id);
      if (target.status !== 'suspended') throw new ConflictError('invalid_status');
      const now = this.service.now();
      target.unsuspend(now);
      await this.service.save(target);
      await this.service.recordOperation(target, 'unsuspended', operator, now);
      return target;
    });
    return this.service.toDetailVo(user);
  }
}

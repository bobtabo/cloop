/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from '../admin/admin-service';
import type { AdminUserService } from './admin-user-service';
import type { AdminUserTargetDto } from './dto/admin-user-target-dto';

/**
 * 利用者を強制ログアウトする UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminUserSessionDelete {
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
   * 利用者のすべてのログイン状態を消し、記録します（利用停止にはしない）。
   *
   * @param dto - 入力の DTO
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Operator 以上でないとき
   * @throws NotFoundError 利用者がいないとき
   */
  async execute(dto: AdminUserTargetDto): Promise<void> {
    const operator = await this.admin.requireRole(dto.accountId, 'operator');
    const user = await this.service.findUser(dto.id);
    await this.service.endSessions(user.requiredId);
    await this.transactions.run(() =>
      this.service.recordOperation(user, 'sessions_deleted', operator, this.service.now()),
    );
  }
}

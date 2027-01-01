/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AdminUserVo } from '../../domain/user/valueobject/admin-user-vo';
import { ConflictError } from '../../errors/conflict-error';
import { serializeError } from '../../support/logging/serialize-error';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from '../admin/admin-service';
import type { AdminUserService } from './admin-user-service';
import type { AdminUserSuspendDto } from './dto/admin-user-suspend-dto';

/**
 * 利用者を利用停止にする UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminUserSuspend {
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
   * 利用者を利用停止にし、理由を記録し、今のログイン状態を消します。
   * ログイン状態を消せなくても、利用停止中の API はリクエストごとに止めるため、利用停止は成功とします。
   *
   * @param dto - 入力の DTO
   * @returns 利用停止にしたあとの利用者の詳細
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Operator 以上でないとき
   * @throws NotFoundError 利用者がいないとき
   * @throws ConflictError 利用停止中のとき（invalid_status）
   */
  async execute(dto: AdminUserSuspendDto): Promise<AdminUserVo> {
    const operator = await this.admin.requireRole(dto.accountId, 'operator');
    const user = await this.transactions.run(async () => {
      const target = await this.service.lockUser(dto.id);
      if (target.status !== 'active') throw new ConflictError('invalid_status');
      const now = this.service.now();
      target.suspend(now);
      await this.service.save(target);
      await this.service.recordOperation(target, 'suspended', operator, now, dto.reason);
      return target;
    });
    try {
      await this.service.endSessions(user.requiredId);
    } catch (error) {
      this.service.logger.warn('user_sessions_not_deleted', { user_id: user.requiredId, error: serializeError(error) });
    }
    return this.service.toDetailVo(user);
  }
}

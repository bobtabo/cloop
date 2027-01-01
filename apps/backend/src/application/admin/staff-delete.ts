/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from './admin-service';
import type { StaffDeleteDto } from './dto/staff-delete-dto';

/**
 * アカウントを削除する（論理削除）UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffDelete {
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
   * アカウントを論理削除し、操作の記録を残します（退職したメンバーなど）。
   * ログイン状態はリクエストごとに DB のアカウントを確かめるため、削除した時点で使えなくなります。
   *
   * @param dto - 入力の DTO
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Administrator でないとき
   * @throws NotFoundError アカウントが無い・削除済みのとき
   * @throws ConflictError 自分自身（self_operation）・最後の利用中の Administrator（last_administrator）のとき
   */
  async execute(dto: StaffDeleteDto): Promise<void> {
    await this.transactions.run(async () => {
      const operator = await this.service.requireRole(dto.accountId, 'administrator');
      const target = await this.service.lockTarget(dto.id, operator);
      await this.service.keepLastAdministrator(target);
      const now = this.service.now();
      target.delete(now);
      await this.service.save(target);
      await this.service.recordOperation(target, 'deleted', operator, 'admin_site', now);
    });
  }
}

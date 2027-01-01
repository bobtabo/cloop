/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Staff } from '../../domain/admin/entity/staff';
import { ConflictError } from '../../errors/conflict-error';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from './admin-service';
import type { StaffUpdateDto } from './dto/staff-update-dto';

/**
 * アカウントの権限を変える UseCase クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffUpdate {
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
   * 利用中のアカウントの権限を変え、操作の記録を残します。
   *
   * @param dto - 入力の DTO
   * @returns 変えたあとのアカウント
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Administrator でないとき
   * @throws NotFoundError アカウントが無い・削除したとき
   * @throws ConflictError 自分自身（self_operation）・利用中でない（invalid_status）・最後の Administrator の権限を下げる（last_administrator）とき
   */
  async execute(dto: StaffUpdateDto): Promise<Staff> {
    return this.transactions.run(async () => {
      const operator = await this.service.requireRole(dto.accountId, 'administrator');
      const target = await this.service.lockTarget(dto.id, operator);
      if (target.status !== 'active') throw new ConflictError('invalid_status');
      const fromRole = target.role;
      if (fromRole === dto.role) return target;
      if (dto.role !== 'administrator') await this.service.keepLastAdministrator(target);
      const now = this.service.now();
      target.changeRole(dto.role, now);
      await this.service.save(target);
      await this.service.recordOperation(target, 'role_changed', operator, 'admin_site', now, {
        fromRole,
        toRole: dto.role,
      });
      return target;
    });
  }
}

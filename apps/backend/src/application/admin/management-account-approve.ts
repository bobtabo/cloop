/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ManagementAccount } from '../../domain/admin/entity/management-account';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from './admin-service';
import type { ManagementAccountApproveDto } from './dto/management-account-approve-dto';

/**
 * 管理サイトからの利用承認の UseCase クラスです（Administrator だけ）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ManagementAccountApprove {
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
   * 利用申請を承認・拒否します。
   *
   * @param dto - 入力の DTO
   * @returns 承認・拒否したあとのアカウント
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・停止されたとき
   * @throws InsufficientRoleError Administrator でないとき
   * @throws NotFoundError アカウントが無いとき
   * @throws ConflictError 利用申請中でないとき（already_decided）
   */
  async execute(dto: ManagementAccountApproveDto): Promise<ManagementAccount> {
    return this.transactions.run(async () => {
      const approver = await this.service.requireRole(dto.accountId, 'administrator');
      return this.service.decide(dto.id, dto.result, approver, 'admin_site');
    });
  }
}

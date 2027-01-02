/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Staff } from '../../domain/admin/entity/staff';
import type { JobQueue } from '../../domain/job/gateway/job-queue';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from './admin-service';
import type { StaffApproveDto } from './dto/staff-approve-dto';

/**
 * 管理サイトからの利用承認の UseCase クラスです（Administrator だけ）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffApprove {
  /**
   * コンストラクタです。
   *
   * @param service - 管理サイトのアカウントの Service
   * @param transactions - トランザクションの実行
   * @param queue - ジョブのキュー（チャットの通知への反映）
   */
  constructor(
    private readonly service: AdminService,
    private readonly transactions: TransactionRunner,
    private readonly queue: Pick<JobQueue, 'sendApprovalMessageUpdate'>,
  ) {}

  /**
   * 利用申請を承認・拒否し、チャットの通知にも反映します（ボタンを消す）。
   *
   * @param dto - 入力の DTO
   * @returns 承認・拒否したあとのアカウント
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否されたとき
   * @throws InsufficientRoleError Administrator でないとき
   * @throws NotFoundError アカウントが無いとき
   * @throws ConflictError 利用申請中でないとき（already_decided）
   */
  async execute(dto: StaffApproveDto): Promise<Staff> {
    const account = await this.transactions.run(async () => {
      const approver = await this.service.requireRole(dto.accountId, 'administrator');
      return this.service.decide(dto.id, dto.result, approver, 'admin_site');
    });
    await this.service.requestApprovalMessageUpdate(account, this.queue);
    return account;
  }
}

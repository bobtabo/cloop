/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { JobQueue } from '../../domain/job/gateway/job-queue';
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
   * @param queue - ジョブのキュー（チャットの通知への反映）
   */
  constructor(
    private readonly service: AdminService,
    private readonly transactions: TransactionRunner,
    private readonly queue: Pick<JobQueue, 'sendApprovalMessageUpdate'>,
  ) {}

  /**
   * アカウントを論理削除し、操作の記録を残します（退職したメンバーなど）。
   * ログイン状態はリクエストごとに DB のアカウントを確かめるため、削除した時点で使えなくなります。
   * 利用申請中に削除したときは、チャットの通知も削除したことに書き換えます（ボタンを消す）。
   *
   * @param dto - 入力の DTO
   * @throws UnauthenticatedError ログイン中のアカウントが無い・拒否・削除されたとき
   * @throws InsufficientRoleError Administrator でないとき
   * @throws NotFoundError アカウントが無い・削除済みのとき
   * @throws ConflictError 自分自身（self_operation）・最後の利用中の Administrator（last_administrator）のとき
   */
  async execute(dto: StaffDeleteDto): Promise<void> {
    const { target, pending } = await this.transactions.run(async () => {
      const operator = await this.service.requireRole(dto.accountId, 'administrator');
      const locked = await this.service.lockTarget(dto.id, operator);
      await this.service.keepLastAdministrator(locked);
      const wasPending = locked.status === 'pending';
      const now = this.service.now();
      locked.delete(now);
      await this.service.save(locked);
      await this.service.recordOperation(locked, 'deleted', operator, 'admin_site', now);
      return { target: locked, pending: wasPending };
    });
    // 決まったあとの通知は、承認・拒否の結果のまま残す
    if (pending) await this.service.requestApprovalMessageUpdate(target, this.queue);
  }
}

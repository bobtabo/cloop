/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ChatNotifier } from '../../domain/notification/gateway/chat-notifier';
import { ApprovalRequestVo } from '../../domain/notification/valueobject/approval-request-vo';
import type { ChatMessageRef } from '../../domain/notification/valueobject/chat-message-ref';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { AdminService } from './admin-service';
import type { ApprovalRequestNotifyDto } from './dto/approval-request-notify-dto';

/**
 * 利用申請をチャットに通知する UseCase クラスです（ワーカー）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ApprovalRequestNotify {
  /**
   * コンストラクタです。
   *
   * @param service - 管理サイトのアカウントの Service
   * @param notifier - 通知のチャット
   * @param transactions - トランザクションの実行
   */
  constructor(
    private readonly service: AdminService,
    private readonly notifier: ChatNotifier,
    private readonly transactions: TransactionRunner,
  ) {}

  /**
   * 利用申請を、承認・拒否のボタン付きで通知し、通知したメッセージを覚えます。
   * 通知の前に承認・拒否されたアカウントは、通知しません。
   * 通知したあとに決まっていれば、再配信のときに通知を書き換えます。
   *
   * @param dto - 入力の DTO
   * @throws ExternalServiceError チャットに送れないとき（再配信で再試行する）
   */
  async execute(dto: ApprovalRequestNotifyDto): Promise<void> {
    const account = await this.service.findById(dto.accountId);
    if (account === null || account.status !== 'pending' || account.deletedAt !== null) {
      // 通知を覚えたあとの書き換えに失敗して再配信されたときは、書き換えだけをやり直す
      const message = account?.approvalMessage ?? null;
      const state = account === null || message === null ? null : await this.service.approvalMessageState(account);
      if (message !== null && state !== null) await this.notifier.updateApprovalMessage(message, state);
      else this.service.logger.info('approval_request_skipped', { account_id: dto.accountId });
      return;
    }
    const message = await this.notifier.postApprovalRequest(
      new ApprovalRequestVo({ ...account, accountId: account.requiredId, requestedAt: account.createdAt }),
    );
    this.service.logger.info('approval_request_notified', { account_id: dto.accountId });
    if (message !== null) await this.remember(dto.accountId, message);
  }

  /**
   * 通知したメッセージを覚えます。
   * 通知している間に管理サイトで決めていれば、すぐに通知を書き換えます。
   *
   * @param accountId - アカウントの ID
   * @param message - 通知したメッセージ
   */
  private async remember(accountId: number, message: ChatMessageRef): Promise<void> {
    const account = await this.transactions.run(async () => {
      const locked = await this.service.lockById(accountId);
      if (locked === null) return null;
      locked.rememberApprovalMessage(message);
      await this.service.save(locked);
      return locked;
    });
    const state = account === null ? null : await this.service.approvalMessageState(account);
    if (state !== null) await this.notifier.updateApprovalMessage(message, state);
  }
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ChatNotifier } from '../../domain/notification/gateway/chat-notifier';
import { ApprovalRequestVo } from '../../domain/notification/valueobject/approval-request-vo';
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
   */
  constructor(
    private readonly service: AdminService,
    private readonly notifier: ChatNotifier,
  ) {}

  /**
   * 利用申請を、承認・拒否のボタン付きで通知します。
   * 通知の前に承認・拒否されたアカウントは、通知しません。
   *
   * @param dto - 入力の DTO
   * @throws ExternalServiceError チャットに送れないとき（再配信で再試行する）
   */
  async execute(dto: ApprovalRequestNotifyDto): Promise<void> {
    const account = await this.service.findById(dto.accountId);
    if (account?.status !== 'pending') {
      this.service.logger.info('approval_request_skipped', { account_id: dto.accountId });
      return;
    }
    await this.notifier.postApprovalRequest(
      new ApprovalRequestVo({ ...account, accountId: account.requiredId, requestedAt: account.createdAt }),
    );
    this.service.logger.info('approval_request_notified', { account_id: dto.accountId });
  }
}

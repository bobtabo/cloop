/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ChatNotifier } from '../../domain/notification/gateway/chat-notifier';
import type { AdminService } from './admin-service';
import type { ApprovalMessageUpdateDto } from './dto/approval-message-update-dto';

/**
 * 管理サイトで決めた利用申請を、チャットの通知に反映する UseCase クラスです（ワーカー）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ApprovalMessageUpdate {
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
   * 利用申請の通知を、決まった内容（承認・拒否、または削除）に書き換え、ボタンを消します。
   * 通知していない・まだ決まっていないときは、何もしません。
   *
   * @param dto - 入力の DTO
   * @throws ExternalServiceError チャットのメッセージを書き換えられないとき（再配信で再試行する）
   */
  async execute(dto: ApprovalMessageUpdateDto): Promise<void> {
    const account = await this.service.findById(dto.accountId);
    const message = account?.approvalMessage ?? null;
    const state = account === null || message === null ? null : await this.service.approvalMessageState(account);
    if (message === null || state === null) {
      this.service.logger.info('approval_message_update_skipped', { account_id: dto.accountId });
      return;
    }
    await this.notifier.updateApprovalMessage(message, state);
    this.service.logger.info('approval_message_updated', { account_id: dto.accountId, state: state.kind });
  }
}

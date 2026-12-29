/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ChatNotifier } from '../../../domain/notification/gateway/chat-notifier';
import type { ApprovalReply } from '../../../domain/notification/valueobject/approval-reply';
import type { ApprovalRequestVo } from '../../../domain/notification/valueobject/approval-request-vo';
import type { Logger } from '../../../support/logging/logger';

/**
 * Slack App の設定が無いとき（ローカル・テスト）の、通知を送らない ChatNotifier クラスです。
 * 送る代わりにログに出します。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StubChatNotifier implements ChatNotifier {
  /**
   * コンストラクタです。
   *
   * @param logger - ロガー
   */
  constructor(private readonly logger: Logger) {}

  /**
   * {@inheritDoc ChatNotifier.postApprovalRequest}
   */
  async postApprovalRequest(request: ApprovalRequestVo): Promise<void> {
    this.logger.info('chat_notification_skipped', { kind: 'approval_request', account_id: request.accountId });
  }

  /**
   * {@inheritDoc ChatNotifier.findUserEmail}
   */
  async findUserEmail(): Promise<string | null> {
    return null;
  }

  /**
   * {@inheritDoc ChatNotifier.reply}
   */
  async reply(_responseUrl: string, reply: ApprovalReply): Promise<void> {
    this.logger.info('chat_notification_skipped', { kind: 'approval_reply', reply: reply.kind });
  }
}

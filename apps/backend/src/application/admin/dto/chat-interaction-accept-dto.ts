/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ChatRequest } from '../../../domain/notification/valueobject/chat-request';
import type { ChatApprovalDto } from './chat-approval-dto';

/**
 * チャット（Slack）からの操作の受け付けの入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ChatInteractionAcceptDto {
  /**
   * コンストラクタです。
   *
   * @param request - 届いたリクエスト（署名の確認に使う）
   * @param approval - 承認・拒否の操作（承認・拒否のボタン以外の操作は null）
   * @param requestId - リクエスト ID（ワーカーのログに引き継ぐ）
   */
  constructor(
    readonly request: ChatRequest,
    readonly approval: ChatApprovalDto | null,
    readonly requestId?: string,
  ) {}
}

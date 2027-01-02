/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApprovalMessageState } from '../valueobject/approval-message-state';
import type { ApprovalReply } from '../valueobject/approval-reply';
import type { ApprovalRequestVo } from '../valueobject/approval-request-vo';
import type { ChatMessageRef } from '../valueobject/chat-message-ref';

/**
 * 運用の通知のチャット（Slack App）のインターフェースです。
 * 管理サイトの利用申請の通知と、承認・拒否の操作への返信を行います。
 * システムエラー・非同期ジョブの異常終了などの通知も、ここに足します。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface ChatNotifier {
  /**
   * 利用申請を、承認・拒否のボタン付きで通知します。
   *
   * @param request - 利用申請
   * @returns 送ったメッセージ（チャットにつないでいなければ null）
   * @throws ExternalServiceError チャットに送れないとき
   */
  postApprovalRequest(request: ApprovalRequestVo): Promise<ChatMessageRef | null>;
  /**
   * 利用申請の通知を、決まった内容に書き換えます（ボタンを消す）。
   *
   * @param message - 書き換えるメッセージ
   * @param state - 決まった内容（承認・拒否、または削除）
   * @throws ExternalServiceError 書き換えられないとき
   */
  updateApprovalMessage(message: ChatMessageRef, state: ApprovalMessageState): Promise<void>;
  /**
   * チャットの利用者のメールアドレスを返します。
   *
   * @param chatUserId - チャットの利用者 ID
   * @returns メールアドレス。
   * 取得できなければ null
   * @throws ExternalServiceError チャットに問い合わせられないとき
   */
  findUserEmail(chatUserId: string): Promise<string | null>;
  /**
   * 承認・拒否の操作に返信します。
   *
   * @param responseUrl - 返信の URL（操作ごとにチャットが発行する）
   * @param reply - 返信の内容
   * @throws ExternalServiceError 返信できないとき
   */
  reply(responseUrl: string, reply: ApprovalReply): Promise<void>;
}

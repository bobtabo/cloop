/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type {
  AccountCleanupMessage,
  ApprovalInteractionMessage,
  ApprovalMessageUpdateMessage,
  ApprovalRequestMessage,
  JobMessage,
} from '../job-message';

/**
 * ジョブのキューのインターフェースです（#13、実装は SQS）。
 * 画像解析などのジョブと、退会の後片付け（#30）・管理サイトの利用申請の通知（#230）を同じキューに送ります。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface JobQueue {
  /**
   * ジョブのメッセージを送ります。
   *
   * @param message - ジョブのメッセージ
   */
  send(message: JobMessage): Promise<void>;

  /**
   * 退会の後片付けのメッセージを送ります。
   *
   * @param message - 後片付けのメッセージ
   */
  sendAccountCleanup(message: AccountCleanupMessage): Promise<void>;

  /**
   * 管理サイトの利用申請の通知のメッセージを送ります。
   *
   * @param message - 利用申請の通知のメッセージ
   */
  sendApprovalRequest(message: ApprovalRequestMessage): Promise<void>;

  /**
   * チャットの承認・拒否の操作のメッセージを送ります。
   *
   * @param message - 承認・拒否の操作のメッセージ
   */
  sendApprovalInteraction(message: ApprovalInteractionMessage): Promise<void>;
  /**
   * 管理サイトで決めた利用申請を、チャットの通知に反映するメッセージを送ります。
   *
   * @param message - 通知に反映するメッセージ
   */
  sendApprovalMessageUpdate(message: ApprovalMessageUpdateMessage): Promise<void>;

  /**
   * 再試行までの間隔（受け取ったメッセージが、次に受け取れるようになるまでの時間）を決めます。
   *
   * @param receiptHandle - 受け取ったメッセージの受信ハンドル
   * @param seconds - 間隔（秒）
   */
  delay(receiptHandle: string, seconds: number): Promise<void>;
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AccountCleanupMessage, JobMessage } from '../job-message';

/**
 * ジョブのキューのインターフェースです（#13。実装は SQS）。
 *
 * 画像解析などのジョブと、退会の後片付け（#30）を同じキューに送ります。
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
   * 再試行までの間隔（受け取ったメッセージが、次に受け取れるようになるまでの時間）を決めます。
   *
   * @param receiptHandle - 受け取ったメッセージの受信ハンドル
   * @param seconds - 間隔（秒）
   */
  delay(receiptHandle: string, seconds: number): Promise<void>;
}

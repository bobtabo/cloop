/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AccountCleanupMessage } from '..';

/**
 * 退会したユーザーの後片付けのキューのインターフェースです（#30。実装は SQS。ジョブと同じキューを使います）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface AccountCleanupQueue {
  /**
   * 退会の後片付けのメッセージを送ります。
   *
   * @param message - 後片付けのメッセージ
   */
  sendAccountCleanup(message: AccountCleanupMessage): Promise<void>;
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { JobMessage } from '..';

/**
 * ジョブのキューのインターフェースです（#13。実装は SQS）。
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
}

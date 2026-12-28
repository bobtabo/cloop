/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { JobMessage } from '../../../domain/job';

/**
 * ジョブの実行の入力（SQS のメッセージと受信回数）の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class JobRunDto {
  /**
   * コンストラクタです。
   *
   * @param message - ジョブのメッセージ
   * @param receiveCount - メッセージの受信回数
   */
  constructor(
    readonly message: JobMessage,
    /** 受信回数（1 から、SQS の ApproximateReceiveCount）。 */
    readonly receiveCount: number,
  ) {}
}

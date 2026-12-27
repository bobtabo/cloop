/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AccountCleanupMessage } from '../../../domain/account';

/**
 * 退会の後片付けの入力（SQS のメッセージと受信回数）の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AccountCleanupDto {
  /**
   * コンストラクタです。
   *
   * @param message - 退会の後片付けのメッセージ
   * @param receiveCount - メッセージの受信回数
   */
  constructor(
    readonly message: AccountCleanupMessage,
    /** 受信回数（1 から。SQS の ApproximateReceiveCount）。 */
    readonly receiveCount: number,
  ) {}
}

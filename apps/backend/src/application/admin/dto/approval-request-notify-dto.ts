/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 利用申請の通知の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ApprovalRequestNotifyDto {
  /**
   * コンストラクタです。
   *
   * @param accountId - 申請したアカウントの ID
   */
  constructor(readonly accountId: number) {}
}

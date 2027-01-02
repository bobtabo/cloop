/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 管理サイトで決めた利用申請を、チャットの通知に反映する入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ApprovalMessageUpdateDto {
  /**
   * コンストラクタです。
   *
   * @param accountId - 承認・拒否・削除したアカウントの ID
   */
  constructor(readonly accountId: number) {}
}

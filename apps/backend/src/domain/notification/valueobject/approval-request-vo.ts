/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 管理サイトの利用申請の通知の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ApprovalRequestVo {
  /**
   * コンストラクタです。
   *
   * @param accountId - 申請したアカウントの ID
   * @param name - 申請したアカウントの名前（無ければ null）
   * @param email - 申請したアカウントのメールアドレス
   * @param requestedAt - 申請の日時（初回ログインの日時）
   */
  constructor(
    readonly accountId: number,
    readonly name: string | null,
    readonly email: string,
    readonly requestedAt: Date,
  ) {}
}

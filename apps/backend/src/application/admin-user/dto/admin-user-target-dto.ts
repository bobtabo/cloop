/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 管理サイトから 1 人の利用者を扱う（詳細・停止解除・強制ログアウト）入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminUserTargetDto {
  /** ログイン状態の管理サイトのアカウントの ID。 */
  accountId = 0;
  /** 利用者のユーザー ID。 */
  id = 0;
}

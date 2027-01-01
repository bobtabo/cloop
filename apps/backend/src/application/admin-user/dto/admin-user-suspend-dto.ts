/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 利用者の利用停止の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminUserSuspendDto {
  /** ログイン状態の管理サイトのアカウントの ID。 */
  accountId = 0;
  /** 利用者のユーザー ID。 */
  id = 0;
  /** 利用停止の理由（利用者には見せない）。 */
  reason = '';
}

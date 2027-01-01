/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * アカウントの削除の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffDeleteDto {
  /** ログイン状態のアカウント（操作する人）の ID。 */
  accountId = 0;
  /** 削除するアカウントの ID。 */
  id = 0;
}

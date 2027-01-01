/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 拒否したアカウントの再申請の許可の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffReapplicationAllowDto {
  /** ログイン状態のアカウント（操作する人）の ID。 */
  accountId = 0;
  /** 再申請を許可するアカウントの ID。 */
  id = 0;
}

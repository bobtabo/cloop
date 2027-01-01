/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * メンテナンスの一覧の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MaintenanceListDto {
  /** ログイン状態の管理サイトのアカウントの ID。 */
  accountId = 0;
  limit = 10;
  page = 1;
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 着用履歴の削除の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordDeleteDto {
  userId = 0;
  wearRecordId = 0;
  /** 削除前のバージョン（楽観排他ロック）。 */
  version = 0;
}

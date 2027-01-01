/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * メンテナンスの開始・予約の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MaintenanceAddDto {
  /** ログイン状態の管理サイトのアカウントの ID。 */
  accountId = 0;
  /** 開始日時（ISO 8601、省略するとすぐに開始）。 */
  startAt: string | null = null;
  /** 終了の予定の日時（ISO 8601、省略すると解除するまで続ける）。 */
  endAt: string | null = null;
  /** スマホアプリに出す文言。 */
  message = '';
}

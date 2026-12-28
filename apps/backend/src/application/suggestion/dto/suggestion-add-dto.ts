/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { DateString, Region, Scene } from '@cloop/shared';

/**
 * 提案の登録の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SuggestionAddDto {
  userId = 0;
  /** 着用予定日（今日・明日）。 */
  targetDate: DateString = '';
  /** 活動地域（null は利用設定の活動地域）。 */
  region: Region | null = null;
  /** 着用シーン。 */
  scene: Scene | null = null;
  /** 着用したいアイテム。 */
  wantedItemIds: number[] = [];
  /** 避けたいアイテム。 */
  avoidedItemIds: number[] = [];
  /** 登録した API のリクエスト ID（ワーカーのログを追えるようにする）。 */
  requestId: string | undefined = undefined;
}

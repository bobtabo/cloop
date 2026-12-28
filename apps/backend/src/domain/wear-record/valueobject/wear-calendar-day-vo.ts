/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { DateString } from '@cloop/shared';

import type { WornItemVo } from './worn-item-vo';

/** カレンダーの 1 件の着用履歴（ID と着用したアイテム）。 */
export type WearCalendarRecord = { id: number; items: readonly WornItemVo[] };

/**
 * カレンダーの 1 日分（着用履歴のある日だけ）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearCalendarDayVo {
  /**
   * コンストラクタです。
   *
   * @param date - 着用日
   * @param records - その日の着用履歴（登録順）
   */
  constructor(
    readonly date: DateString,
    readonly records: readonly WearCalendarRecord[],
  ) {}
}

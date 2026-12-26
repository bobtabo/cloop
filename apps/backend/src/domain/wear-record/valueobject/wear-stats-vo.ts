import type { DateString } from '@cloop/shared';

/** アイテムの着用の集計（着用履歴から数える）。 */
export class WearStatsVo {
  constructor(
    readonly itemId: number,
    /** 最終着用日（未着用は null）。 */
    readonly lastWornOn: DateString | null,
    readonly wearCount: number,
  ) {}

  /** 未着用。 */
  static none(itemId: number): WearStatsVo {
    return new WearStatsVo(itemId, null, 0);
  }
}

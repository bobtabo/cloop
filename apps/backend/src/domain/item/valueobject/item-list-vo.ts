import type { ItemSummaryVo } from './item-summary-vo';

/** アイテムの一覧の 1 ページ。 */
export class ItemListVo {
  constructor(
    readonly items: readonly ItemSummaryVo[],
    /** 次のページのカーソル（最後のページは null）。 */
    readonly nextCursor: string | null,
  ) {}
}

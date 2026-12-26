import type { Category } from '@cloop/shared';

import type { ItemSort, SortType } from '../../../../domain/item/valueobject/item-cursor';

/** アイテムの一覧の入力。 */
export class ItemListDto {
  constructor(
    readonly userId: number,
    readonly keyword: string | null,
    readonly categories: readonly Category[],
    readonly favoritesOnly: boolean,
    readonly sort: ItemSort,
    readonly sortType: SortType,
    readonly limit: number,
    /** 前のページの応答の next_cursor。 */
    readonly cursor: string | null,
  ) {}
}

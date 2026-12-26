import type { Category } from '@cloop/shared';

import type { ItemCursor, ItemSort, SortType } from '../valueobject/item-cursor';

/** アイテムの一覧の検索条件（#32・#41）。論理削除済みは含めない。 */
export class ItemCondition {
  constructor(
    readonly userId: number,
    /** 名前・ブランド・素材・メモの部分一致。 */
    readonly keyword: string | null,
    readonly categories: readonly Category[],
    readonly favoritesOnly: boolean,
    readonly sort: ItemSort,
    readonly sortType: SortType,
    /** 1 ページの件数（リポジトリは次のページの有無を見るため 1 件多く読む）。 */
    readonly limit: number,
    /** 前のページの最後の行の位置。 */
    readonly after: ItemCursor | null,
  ) {}

  /** キーワードを LIKE の部分一致のパターンにする（%・_・\ はそのままの文字として探す）。 */
  keywordPattern(): string | null {
    return this.keyword === null ? null : `%${this.keyword.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  }
}

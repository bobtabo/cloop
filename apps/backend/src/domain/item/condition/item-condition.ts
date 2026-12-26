import type { Category, Color, DateString, Thickness } from '@cloop/shared';

import type { ItemFields } from '../entity/item';
import type { ItemCursor, ItemSort, SortType } from '../valueobject/item-cursor';

/** テーブルの列にない検索条件（一覧の絞り込み・並び替え・ページ）。 */
export type ItemSearch = {
  /** 名前・ブランド・素材・メモの部分一致。 */
  keyword: string | null;
  /** いずれかのカテゴリー（空なら絞らない）。 */
  categories: readonly Category[];
  sort: ItemSort;
  sortType: SortType;
  /** 1 ページの件数（リポジトリは次のページの有無を見るため 1 件多く読む。null は件数で区切らない）。 */
  limit: number | null;
  /** 前のページの最後の行の位置。 */
  after: ItemCursor | null;
};

/**
 * アイテム（items）の検索条件。エンティティと同じ項目を持ち、指定した項目（null 以外）で絞る。
 * 論理削除済みは、条件にかかわらず含めない（そのため deletedAt は持たない。#29）。
 */
export class ItemCondition {
  readonly id: number | null;
  readonly userId: number | null;
  readonly name: string | null;
  readonly category: Category | null;
  readonly color: Color | null;
  readonly pattern: string | null;
  readonly material: string | null;
  readonly thickness: Thickness | null;
  readonly size: string | null;
  readonly brand: string | null;
  readonly purchasePrice: number | null;
  readonly purchaseDate: DateString | null;
  readonly purchaseShop: string | null;
  readonly memo: string | null;
  /** true ならお気に入りだけ。 */
  readonly isFavorite: boolean | null;
  readonly version: number | null;
  readonly createdAt: Date | null;
  readonly updatedAt: Date | null;
  readonly keyword: string | null;
  readonly categories: readonly Category[];
  readonly sort: ItemSort;
  readonly sortType: SortType;
  readonly limit: number | null;
  readonly after: ItemCursor | null;

  constructor(fields: Partial<Omit<ItemFields, 'deletedAt'> & ItemSearch> = {}) {
    this.id = fields.id ?? null;
    this.userId = fields.userId ?? null;
    this.name = fields.name ?? null;
    this.category = fields.category ?? null;
    this.color = fields.color ?? null;
    this.pattern = fields.pattern ?? null;
    this.material = fields.material ?? null;
    this.thickness = fields.thickness ?? null;
    this.size = fields.size ?? null;
    this.brand = fields.brand ?? null;
    this.purchasePrice = fields.purchasePrice ?? null;
    this.purchaseDate = fields.purchaseDate ?? null;
    this.purchaseShop = fields.purchaseShop ?? null;
    this.memo = fields.memo ?? null;
    this.isFavorite = fields.isFavorite ?? null;
    this.version = fields.version ?? null;
    this.createdAt = fields.createdAt ?? null;
    this.updatedAt = fields.updatedAt ?? null;
    this.keyword = fields.keyword ?? null;
    this.categories = fields.categories ?? [];
    this.sort = fields.sort ?? 'created_at';
    this.sortType = fields.sortType ?? 'desc';
    this.limit = fields.limit ?? null;
    this.after = fields.after ?? null;
  }

  /** キーワードを LIKE の部分一致のパターンにする（%・_・\ はそのままの文字として探す）。 */
  keywordPattern(): string | null {
    return this.keyword === null ? null : `%${this.keyword.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  }
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Category, Color, DateString, Thickness } from '@cloop/shared';

import type { ItemFields } from '../entity/item';
import type { ItemCursor, ItemSort, SortType } from '../valueobject/item-cursor';
import { assign } from '../../../support/mappers/assign';

/** テーブルの列にない検索条件（一覧の絞り込み・並び替え・ページ）。 */
export type ItemSearch = {
  /** いずれかのアイテム ID。 */
  ids: readonly number[] | null;
  /** 名前・ブランド・素材・メモの部分一致。 */
  keyword: string | null;
  /** いずれかのカテゴリー（null は絞らない）。 */
  categories: readonly Category[] | null;
  sort: ItemSort;
  sortType: SortType;
  /** 1 ページの件数（リポジトリは次のページの有無を見るため 1 件多く読む、null は件数で区切らない）。 */
  limit: number | null;
  /** 前のページの最後の行の位置。 */
  after: ItemCursor | null;
  /**
   * 読んだ行を、トランザクションが終わるまで共有ロックするか（トランザクションの中で使います）。
   * アイテムの編集（画像の差し替え）と順番に進めたいとき（着用履歴に代表画像を記録するとき）に使います。
   */
  forShare: boolean;
};

/**
 * アイテム（items）の検索条件クラスです。
 * エンティティと同じ項目を持ち、指定した項目（null 以外）で絞ります。
 * 論理削除済みは、条件にかかわらず含めません（そのため deletedAt は持ちません、#29）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemCondition {
  readonly id: number | null = null;
  readonly userId: number | null = null;
  readonly name: string | null = null;
  readonly category: Category | null = null;
  readonly color: Color | null = null;
  readonly pattern: string | null = null;
  readonly material: string | null = null;
  readonly thickness: Thickness | null = null;
  readonly size: string | null = null;
  readonly brand: string | null = null;
  readonly purchasePrice: number | null = null;
  readonly purchaseDate: DateString | null = null;
  readonly purchaseShop: string | null = null;
  readonly memo: string | null = null;
  /** true ならお気に入りだけ。 */
  readonly isFavorite: boolean | null = null;
  readonly version: number | null = null;
  readonly createdAt: Date | null = null;
  readonly updatedAt: Date | null = null;
  readonly ids: readonly number[] | null = null;
  readonly keyword: string | null = null;
  readonly categories: readonly Category[] | null = null;
  readonly sort: ItemSort = 'created_at';
  readonly sortType: SortType = 'desc';
  readonly limit: number | null = null;
  readonly after: ItemCursor | null = null;
  readonly forShare: boolean = false;

  /**
   * コンストラクタです。
   *
   * @param fields - 指定する条件の値
   */
  constructor(fields: Partial<Omit<ItemFields, 'deletedAt'> & ItemSearch> = {}) {
    assign(this, fields);
  }

  /**
   * キーワードを、LIKE の部分一致のパターンにします（%・_・\ はそのままの文字として探します）。
   *
   * @returns LIKE のパターン。
   * キーワードが無ければ null
   */
  keywordPattern(): string | null {
    return this.keyword === null ? null : `%${this.keyword.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  }
}

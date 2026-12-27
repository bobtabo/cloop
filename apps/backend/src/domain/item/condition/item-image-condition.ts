/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ItemImageFields } from '../entity/item-image';
import { assign } from '../../../support/mappers/assign';

/** テーブルの列にない検索条件。 */
export type ItemImageSearch = {
  /** いずれかの画像 ID。 */
  ids: readonly number[] | null;
  /** いずれかのアイテム ID。 */
  itemIds: readonly number[] | null;
  /** いずれかの保存先のキー。 */
  storageKeys: readonly string[] | null;
};

/**
 * アイテムの画像（item_images）の検索条件クラスです。
 *
 * エンティティと同じ項目を持ち、指定した項目（null 以外）で絞ります。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemImageCondition {
  readonly id: number | null = null;
  readonly itemId: number | null = null;
  readonly storageKey: string | null = null;
  readonly sortOrder: number | null = null;
  readonly createdAt: Date | null = null;
  readonly ids: readonly number[] | null = null;
  readonly itemIds: readonly number[] | null = null;
  readonly storageKeys: readonly string[] | null = null;

  /**
   * コンストラクタです。
   *
   * @param fields - 指定する条件の値
   */
  constructor(fields: Partial<ItemImageFields & ItemImageSearch> = {}) {
    assign(this, fields);
  }
}

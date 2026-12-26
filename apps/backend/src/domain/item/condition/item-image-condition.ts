import type { ItemImageFields } from '../entity/item-image';
import { assign } from '../../../support/mappers/assign';

/** テーブルの列にない検索条件。 */
export type ItemImageSearch = {
  /** いずれかの画像 ID。 */
  ids: readonly number[] | null;
  /** いずれかのアイテム ID。 */
  itemIds: readonly number[] | null;
};

/** アイテムの画像（item_images）の検索条件。エンティティと同じ項目を持ち、指定した項目（null 以外）で絞る。 */
export class ItemImageCondition {
  readonly id: number | null = null;
  readonly itemId: number | null = null;
  readonly storageKey: string | null = null;
  readonly sortOrder: number | null = null;
  readonly createdAt: Date | null = null;
  readonly ids: readonly number[] | null = null;
  readonly itemIds: readonly number[] | null = null;

  constructor(fields: Partial<ItemImageFields & ItemImageSearch> = {}) {
    assign(this, fields);
  }
}

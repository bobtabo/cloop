import type { ItemImageFields } from '../entity/item-image';

/** テーブルの列にない検索条件。 */
export type ItemImageSearch = {
  /** いずれかの画像 ID。 */
  ids: readonly number[] | null;
  /** いずれかのアイテム ID。 */
  itemIds: readonly number[] | null;
};

/** アイテムの画像（item_images）の検索条件。エンティティと同じ項目を持ち、指定した項目（null 以外）で絞る。 */
export class ItemImageCondition {
  readonly id: number | null;
  readonly itemId: number | null;
  readonly storageKey: string | null;
  readonly sortOrder: number | null;
  readonly createdAt: Date | null;
  readonly ids: readonly number[] | null;
  readonly itemIds: readonly number[] | null;

  constructor(fields: Partial<ItemImageFields & ItemImageSearch> = {}) {
    this.id = fields.id ?? null;
    this.itemId = fields.itemId ?? null;
    this.storageKey = fields.storageKey ?? null;
    this.sortOrder = fields.sortOrder ?? null;
    this.createdAt = fields.createdAt ?? null;
    this.ids = fields.ids ?? null;
    this.itemIds = fields.itemIds ?? null;
  }
}

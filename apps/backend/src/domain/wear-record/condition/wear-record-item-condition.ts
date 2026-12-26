import type { Category } from '@cloop/shared';

import type { WearRecordItemFields } from '../entity/wear-record-item';

/** テーブルの列にない検索条件。 */
export type WearRecordItemSearch = {
  /** いずれかのアイテム ID。 */
  itemIds: readonly number[] | null;
  /** いずれかの画像のキー。 */
  itemImageKeys: readonly string[] | null;
};

/** 着用したアイテム（wear_record_items）の検索条件。エンティティと同じ項目を持ち、指定した項目（null 以外）で絞る。 */
export class WearRecordItemCondition {
  readonly wearRecordId: number | null;
  readonly itemId: number | null;
  readonly userId: number | null;
  readonly itemName: string | null;
  readonly itemCategory: Category | null;
  readonly itemImageKey: string | null;
  readonly itemIds: readonly number[] | null;
  readonly itemImageKeys: readonly string[] | null;

  constructor(fields: Partial<WearRecordItemFields & WearRecordItemSearch> = {}) {
    this.wearRecordId = fields.wearRecordId ?? null;
    this.itemId = fields.itemId ?? null;
    this.userId = fields.userId ?? null;
    this.itemName = fields.itemName ?? null;
    this.itemCategory = fields.itemCategory ?? null;
    this.itemImageKey = fields.itemImageKey ?? null;
    this.itemIds = fields.itemIds ?? null;
    this.itemImageKeys = fields.itemImageKeys ?? null;
  }
}

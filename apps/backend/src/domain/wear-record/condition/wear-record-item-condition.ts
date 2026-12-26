import type { Category } from '@cloop/shared';

import type { WearRecordItemFields } from '../entity/wear-record-item';
import { assign } from '../../../support/mappers/assign';

/** テーブルの列にない検索条件。 */
export type WearRecordItemSearch = {
  /** いずれかのアイテム ID。 */
  itemIds: readonly number[] | null;
  /** いずれかの画像のキー。 */
  itemImageKeys: readonly string[] | null;
};

/** 着用したアイテム（wear_record_items）の検索条件。エンティティと同じ項目を持ち、指定した項目（null 以外）で絞る。 */
export class WearRecordItemCondition {
  readonly wearRecordId: number | null = null;
  readonly itemId: number | null = null;
  readonly userId: number | null = null;
  readonly itemName: string | null = null;
  readonly itemCategory: Category | null = null;
  readonly itemImageKey: string | null = null;
  readonly itemIds: readonly number[] | null = null;
  readonly itemImageKeys: readonly string[] | null = null;

  constructor(fields: Partial<WearRecordItemFields & WearRecordItemSearch> = {}) {
    assign(this, fields);
  }
}

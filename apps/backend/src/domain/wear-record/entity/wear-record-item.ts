import type { Category } from '@cloop/shared';

/** 着用したアイテムの列（wear_record_items）。 */
export type WearRecordItemFields = {
  wearRecordId: number;
  /** アイテム ID（論理削除済みのアイテムも参照する）。 */
  itemId: number;
  userId: number;
  /** 記録した時点のアイテム名。 */
  itemName: string;
  /** 記録した時点のカテゴリー。 */
  itemCategory: Category;
  /** 記録した時点の代表画像のキー（アイテムの写真を差し替えても消さない）。 */
  itemImageKey: string | null;
};

/** 着用したアイテム（wear_record_items の 1 行）。着用履歴の登録・編集は #138 で足す。 */
export class WearRecordItem {
  wearRecordId: number;
  itemId: number;
  userId: number;
  itemName: string;
  itemCategory: Category;
  itemImageKey: string | null;

  constructor(fields: WearRecordItemFields) {
    this.wearRecordId = fields.wearRecordId;
    this.itemId = fields.itemId;
    this.userId = fields.userId;
    this.itemName = fields.itemName;
    this.itemCategory = fields.itemCategory;
    this.itemImageKey = fields.itemImageKey;
  }
}

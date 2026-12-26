/** アイテムの画像の列（item_images）。 */
export type ItemImageFields = {
  /** 未登録は null。 */
  id: number | null;
  itemId: number;
  /** 保存領域（items/）のキー。 */
  storageKey: string;
  /** 表示順（0 が代表画像）。 */
  sortOrder: number;
  createdAt: Date;
};

/** アイテムの画像（item_images の 1 行）。 */
export class ItemImage {
  id: number | null;
  itemId: number;
  storageKey: string;
  sortOrder: number;
  createdAt: Date;

  constructor(fields: ItemImageFields) {
    this.id = fields.id;
    this.itemId = fields.itemId;
    this.storageKey = fields.storageKey;
    this.sortOrder = fields.sortOrder;
    this.createdAt = fields.createdAt;
  }

  /** 新しい画像（未登録）。 */
  static create(itemId: number, storageKey: string, sortOrder: number, now: Date): ItemImage {
    return new ItemImage({ id: null, itemId, storageKey, sortOrder, createdAt: now });
  }

  /** 登録済みの ID（未登録で呼んだら誤り）。 */
  get requiredId(): number {
    if (this.id === null) throw new Error('未登録の画像です');
    return this.id;
  }
}

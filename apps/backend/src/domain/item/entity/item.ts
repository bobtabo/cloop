import type { Category, Color, DateString, Thickness } from '@cloop/shared';

/** アイテムの属性（ユーザーが入力・確認する値。#1・#20）。 */
export type ItemAttributes = {
  name: string;
  category: Category;
  color: Color | null;
  pattern: string | null;
  material: string | null;
  thickness: Thickness | null;
  size: string | null;
  brand: string | null;
  purchasePrice: number | null;
  /** 購入日（今日以前）。 */
  purchaseDate: DateString | null;
  purchaseShop: string | null;
  memo: string | null;
};

/** アイテムの列（items）。 */
export type ItemFields = ItemAttributes & {
  /** 未登録は null。 */
  id: number | null;
  userId: number;
  isFavorite: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
};

/** アイテム（items の 1 行）。 */
export class Item {
  id: number | null;
  userId: number;
  name: string;
  category: Category;
  color: Color | null;
  pattern: string | null;
  material: string | null;
  thickness: Thickness | null;
  size: string | null;
  brand: string | null;
  purchasePrice: number | null;
  purchaseDate: DateString | null;
  purchaseShop: string | null;
  memo: string | null;
  isFavorite: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;

  constructor(fields: ItemFields) {
    this.id = fields.id;
    this.userId = fields.userId;
    this.name = fields.name;
    this.category = fields.category;
    this.color = fields.color;
    this.pattern = fields.pattern;
    this.material = fields.material;
    this.thickness = fields.thickness;
    this.size = fields.size;
    this.brand = fields.brand;
    this.purchasePrice = fields.purchasePrice;
    this.purchaseDate = fields.purchaseDate;
    this.purchaseShop = fields.purchaseShop;
    this.memo = fields.memo;
    this.isFavorite = fields.isFavorite;
    this.version = fields.version;
    this.createdAt = fields.createdAt;
    this.updatedAt = fields.updatedAt;
    this.deletedAt = fields.deletedAt;
  }

  /** 新しいアイテム（未登録。お気に入りでない・version 0）。 */
  static create(userId: number, attributes: ItemAttributes, now: Date): Item {
    return new Item({
      ...attributes,
      id: null,
      userId,
      isFavorite: false,
      version: 0,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });
  }

  /** 登録済みの ID（未登録で呼んだら誤り）。 */
  get requiredId(): number {
    if (this.id === null) throw new Error('未登録のアイテムです');
    return this.id;
  }

  /** 属性を変える。 */
  changeAttributes(attributes: ItemAttributes, now: Date): void {
    Object.assign(this, attributes);
    this.updatedAt = now;
  }

  /** 論理削除する。 */
  softDelete(now: Date): void {
    this.deletedAt = now;
    this.updatedAt = now;
  }

  /** 属性だけを取り出す。 */
  attributes(): ItemAttributes {
    return {
      name: this.name,
      category: this.category,
      color: this.color,
      pattern: this.pattern,
      material: this.material,
      thickness: this.thickness,
      size: this.size,
      brand: this.brand,
      purchasePrice: this.purchasePrice,
      purchaseDate: this.purchaseDate,
      purchaseShop: this.purchaseShop,
      memo: this.memo,
    };
  }
}

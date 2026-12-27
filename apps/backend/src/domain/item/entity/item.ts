/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Category, Color, DateString, Thickness } from '@cloop/shared';
import { assign, attributes } from '../../../support/mappers/assign';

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

/** 属性でない列（attributes() で除く）。 */
const ITEM_COLUMNS_NOT_ATTRIBUTES = ['id', 'userId', 'isFavorite', 'version', 'createdAt', 'updatedAt', 'deletedAt'];

/** アイテム名・ブランドの長さの上限（items.name・items.brand）。 */
export const ITEM_NAME_MAX_LENGTH = 100;
export const ITEM_BRAND_MAX_LENGTH = 100;

/**
 * 文字（コードポイント）の数で切り詰めます。
 *
 * @param value - 切り詰める文字列
 * @param max - 文字数の上限
 * @returns 切り詰めた文字列
 */
const truncate = (value: string, max: number): string => [...value].slice(0, max).join('');

/**
 * アイテム（items の 1 行）のエンティティクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class Item {
  id!: number | null;
  userId!: number;
  name!: string;
  category!: Category;
  color!: Color | null;
  pattern!: string | null;
  material!: string | null;
  thickness!: Thickness | null;
  size!: string | null;
  brand!: string | null;
  purchasePrice!: number | null;
  purchaseDate!: DateString | null;
  purchaseShop!: string | null;
  memo!: string | null;
  isFavorite!: boolean;
  version!: number;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt!: Date | null;

  /**
   * コンストラクタです。
   *
   * @param fields - 列の値
   */
  constructor(fields: ItemFields) {
    assign(this, fields);
  }

  /**
   * 新しいアイテム（未登録。お気に入りでない・version 0）を作ります。
   *
   * @param userId - ユーザー ID
   * @param attributes - アイテムの属性
   * @param now - 現在の日時
   * @returns 未登録のアイテム
   */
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

  /**
   * 登録済みの ID を返します。
   *
   * @returns アイテム ID
   * @throws Error 未登録のとき（呼び出しの誤り）
   */
  get requiredId(): number {
    if (this.id === null) throw new Error('未登録のアイテムです');
    return this.id;
  }

  /**
   * 属性を変えます。
   *
   * @param attributes - アイテムの属性
   * @param now - 現在の日時
   */
  changeAttributes(attributes: ItemAttributes, now: Date): void {
    Object.assign(this, attributes);
    this.updatedAt = now;
  }

  /**
   * 商品情報で、アイテム名・ブランドを上書きします（#35。ブランドは取れたときだけ）。
   *
   * 外部の値は長さの上限を超えることがあるため、列の長さに切り詰めます。
   *
   * @param product - 商品名とブランド
   * @param now - 現在の日時
   */
  applyProduct(product: { productName: string; brand: string | null }, now: Date): void {
    this.name = truncate(product.productName, ITEM_NAME_MAX_LENGTH);
    if (product.brand !== null && product.brand.trim() !== '') {
      this.brand = truncate(product.brand.trim(), ITEM_BRAND_MAX_LENGTH);
    }
    this.updatedAt = now;
  }

  /**
   * 更新日時だけを進めます（関連の行だけを変えたとき）。
   *
   * @param now - 現在の日時
   */
  touch(now: Date): void {
    this.updatedAt = now;
  }

  /**
   * 論理削除します。
   *
   * @param now - 現在の日時
   */
  softDelete(now: Date): void {
    this.deletedAt = now;
    this.updatedAt = now;
  }

  /**
   * 属性だけを取り出します。
   *
   * @returns アイテムの属性
   */
  attributes(): ItemAttributes {
    return attributes(this, ITEM_COLUMNS_NOT_ATTRIBUTES) as ItemAttributes;
  }
}

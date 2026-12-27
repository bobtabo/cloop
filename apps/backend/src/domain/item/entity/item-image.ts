/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { assign } from '../../../support/mappers/assign';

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

/**
 * アイテムの画像（item_images の 1 行）のエンティティクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemImage {
  id!: number | null;
  itemId!: number;
  storageKey!: string;
  sortOrder!: number;
  createdAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 列の値
   */
  constructor(fields: ItemImageFields) {
    assign(this, fields);
  }

  /**
   * 新しい画像（未登録）を作ります。
   *
   * @param itemId - アイテム ID
   * @param storageKey - 保存領域のキー
   * @param sortOrder - 表示順（0 から）
   * @param now - 現在の日時
   * @returns 未登録の画像
   */
  static create(itemId: number, storageKey: string, sortOrder: number, now: Date): ItemImage {
    return new ItemImage({ id: null, itemId, storageKey, sortOrder, createdAt: now });
  }

  /**
   * 登録済みの ID を返します。
   *
   * @returns 画像 ID
   * @throws Error 未登録のとき（呼び出しの誤り）
   */
  get requiredId(): number {
    if (this.id === null) throw new Error('未登録の画像です');
    return this.id;
  }
}

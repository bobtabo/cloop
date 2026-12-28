/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Category } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';

/**
 * 着用したアイテム（登録時点のアイテム名・カテゴリー・代表画像と、いまアイテムが論理削除済みか）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WornItemVo {
  readonly itemId!: number;
  readonly itemName!: string;
  readonly itemCategory!: Category;
  /** 登録時点の代表画像の署名付き URL。 */
  readonly imageUrl!: string | null;
  readonly isDeleted!: boolean;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<WornItemVo, never>) {
    assign(this, fields);
  }
}

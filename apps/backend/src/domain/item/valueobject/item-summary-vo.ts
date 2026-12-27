/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Category, Color } from '@cloop/shared';
import { assign } from '../../../support/mappers/assign';

/**
 * 一覧のアイテム（代表画像は表示用の URL）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemSummaryVo {
  readonly id!: number;
  readonly name!: string;
  readonly category!: Category;
  readonly color!: Color | null;
  readonly brand!: string | null;
  readonly isFavorite!: boolean;
  /** 代表画像の URL（画像が無ければ null）。 */
  readonly imageUrl!: string | null;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<ItemSummaryVo, never>) {
    assign(this, fields);
  }
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { toJstDateTime } from '@cloop/shared';

import type { ItemDetailVo } from '../../domain/item/valueobject/item-detail-vo';
import type { ItemListVo } from '../../domain/item/valueobject/item-list-vo';
import type { ItemSummaryVo } from '../../domain/item/valueobject/item-summary-vo';
import { toSnakeCase } from '../../support/mappers/case';

/**
 * アイテムの応答（値オブジェクト → API の形、スネークケース・日本時間の日時）の Response クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemResponse {
  /**
   * 詳細（OpenAPI の Item）の応答を作ります。
   *
   * @param vo - 値オブジェクト
   * @returns 詳細の応答の本文
   */
  static detail(vo: ItemDetailVo) {
    return toSnakeCase(vo, { formatDate: toJstDateTime });
  }

  /**
   * 一覧の 1 件の応答を作ります。
   *
   * @param vo - 値オブジェクト
   * @returns 一覧の 1 件の応答の本文
   */
  static summary(vo: ItemSummaryVo) {
    return toSnakeCase(vo, { formatDate: toJstDateTime });
  }

  /**
   * 一覧の 1 ページの応答を作ります。
   *
   * @param vo - 値オブジェクト
   * @returns 一覧の応答の本文
   */
  static list(vo: ItemListVo) {
    return toSnakeCase(vo, { formatDate: toJstDateTime });
  }
}

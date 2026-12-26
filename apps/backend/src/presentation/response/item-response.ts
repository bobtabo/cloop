import { toJstDateTime } from '@cloop/shared';

import type { ItemDetailVo } from '../../domain/item/valueobject/item-detail-vo';
import type { ItemListVo } from '../../domain/item/valueobject/item-list-vo';
import type { ItemSummaryVo } from '../../domain/item/valueobject/item-summary-vo';
import { toSnakeCase } from '../../support/mappers/case';

/** アイテムの応答（値オブジェクト → API の形。スネークケース・日本時間の日時）。 */
export class ItemResponse {
  /** 詳細（OpenAPI の Item）。 */
  static detail(vo: ItemDetailVo) {
    return toSnakeCase(vo, { formatDate: toJstDateTime });
  }

  /** 一覧の 1 件。 */
  static summary(vo: ItemSummaryVo) {
    return toSnakeCase(vo, { formatDate: toJstDateTime });
  }

  /** 一覧の 1 ページ。 */
  static list(vo: ItemListVo) {
    return toSnakeCase(vo, { formatDate: toJstDateTime });
  }
}

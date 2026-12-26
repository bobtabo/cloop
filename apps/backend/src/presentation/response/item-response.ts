import { toJstDateTime } from '@cloop/shared';

import type { ItemDetailVo } from '../../domain/item/valueobject/item-detail-vo';
import type { ItemListVo } from '../../domain/item/valueobject/item-list-vo';
import type { ItemSummaryVo } from '../../domain/item/valueobject/item-summary-vo';

/** アイテムの応答（値オブジェクト → API の形。スネークケース・日本時間の日時）。 */
export class ItemResponse {
  /** 詳細（OpenAPI の Item）。 */
  static detail(vo: ItemDetailVo) {
    return {
      id: vo.id,
      name: vo.name,
      category: vo.category,
      color: vo.color,
      pattern: vo.pattern,
      material: vo.material,
      thickness: vo.thickness,
      size: vo.size,
      brand: vo.brand,
      purchase_price: vo.purchasePrice,
      purchase_date: vo.purchaseDate,
      purchase_shop: vo.purchaseShop,
      memo: vo.memo,
      is_favorite: vo.isFavorite,
      images: vo.images.map((image) => ({ id: image.id, url: image.url })),
      product: vo.product
        ? {
            service: vo.product.service,
            product_name: vo.product.productName,
            price: vo.product.price,
            shop_name: vo.product.shopName,
            url: vo.product.url,
            fetched_at: toJstDateTime(vo.product.fetchedAt),
          }
        : null,
      last_worn_on: vo.lastWornOn,
      wear_count: vo.wearCount,
      version: vo.version,
      created_at: toJstDateTime(vo.createdAt),
      updated_at: toJstDateTime(vo.updatedAt),
    };
  }

  /** 一覧の 1 件。 */
  static summary(vo: ItemSummaryVo) {
    return {
      id: vo.id,
      name: vo.name,
      category: vo.category,
      color: vo.color,
      brand: vo.brand,
      is_favorite: vo.isFavorite,
      image_url: vo.imageUrl,
    };
  }

  /** 一覧の 1 ページ。 */
  static list(vo: ItemListVo) {
    return { items: vo.items.map((item) => ItemResponse.summary(item)), next_cursor: vo.nextCursor };
  }
}

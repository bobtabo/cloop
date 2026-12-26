import { Category } from '@cloop/shared';

import { NotFoundError } from '../../../domain/error';
import { ItemProductCondition } from '../../../domain/item/condition/item-product-condition';
import type { Item } from '../../../domain/item/entity/item';
import { ItemProduct } from '../../../domain/item/entity/item-product';
import type { ItemProductRepository } from '../../../domain/item/repository/item-product-repository';
import type { ProductSearcher } from '../../../domain/product/gateway/product-searcher';
import type { ProductVo } from '../../../domain/product/valueobject/product-vo';

export type ProductServiceDeps = {
  /** 検索する順の外部サービス（楽天市場 → Yahoo!ショッピング。#35）。 */
  productSearchers: readonly ProductSearcher[];
  itemProducts: ItemProductRepository;
};

/** 商品情報連携のユースケースに共通の処理（#5・#35）。 */
export class ProductService {
  constructor(private readonly deps: ProductServiceDeps) {}

  /** 検索キーワード（ブランド・アイテム名・カテゴリーの表示名をつなげる。#35）。 */
  keyword(item: Item): string {
    return [item.brand, item.name, Category.get(item.category).label]
      .filter((word): word is string => word !== null && word.trim() !== '')
      .map((word) => word.trim())
      .join(' ');
  }

  /**
   * 外部サービスを順に検索し、最初に見つかった商品（1 件目）を返す。横断して比べない（#35）。
   * どのサービスにもなければ 404（product_not_found）。
   */
  async search(keyword: string): Promise<ProductVo> {
    for (const searcher of this.deps.productSearchers) {
      const product = await searcher.searchFirst(keyword);
      if (product) return product;
    }
    throw new NotFoundError('product_not_found');
  }

  /** 商品情報をアイテムに紐付ける（取得し直したときは上書きする。トランザクションの中で呼ぶ）。 */
  link(item: Item, product: ProductVo, now: Date): Promise<void> {
    return this.deps.itemProducts.save(new ItemProduct({ ...product, itemId: item.requiredId, fetchedAt: now }));
  }

  /** 紐付けた商品情報を消す。紐付けていなければ 404（トランザクションの中で呼ぶ）。 */
  async unlink(item: Item): Promise<void> {
    const condition = new ItemProductCondition({ itemId: item.requiredId });
    if (!(await this.deps.itemProducts.findById(condition))) throw new NotFoundError();
    await this.deps.itemProducts.deleteByCondition(condition);
  }
}

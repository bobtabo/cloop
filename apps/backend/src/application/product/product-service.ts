/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category } from '@cloop/shared';

import { NotFoundError } from '../../support/errors/not-found-error';
import { ItemProductCondition } from '../../domain/item/condition/item-product-condition';
import type { Item } from '../../domain/item/entity/item';
import { ItemProduct } from '../../domain/item/entity/item-product';
import type { ItemProductRepository } from '../../domain/item/repository/item-product-repository';
import type { ProductSearcher } from '../../domain/product/gateway/product-searcher';
import type { ProductVo } from '../../domain/product/valueobject/product-vo';

export type ProductServiceDeps = {
  /** 検索する順の外部サービス（楽天市場 → Yahoo!ショッピング。#35）。 */
  productSearchers: readonly ProductSearcher[];
  itemProducts: ItemProductRepository;
};

/**
 * 商品情報連携のユースケースに共通の処理をまとめる Service クラスです（#5・#35）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ProductService {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存する部品
   */
  constructor(private readonly deps: ProductServiceDeps) {}

  /**
   * 検索キーワード（ブランド・アイテム名・カテゴリーの表示名をつなげる。#35）を作ります。
   *
   * @param item - アイテム
   * @returns 検索キーワード
   */
  keyword(item: Item): string {
    return [item.brand, item.name, Category.get(item.category).label]
      .filter((word): word is string => word !== null && word.trim() !== '')
      .map((word) => word.trim())
      .join(' ');
  }

  /**
   * 外部サービスを順に検索し、最初に見つかった商品（1 件目）を返します。横断して比べません（#35）。
   *
   * @param keyword - 検索キーワード
   * @returns 見つかった商品
   * @throws NotFoundError どのサービスにも無いとき（product_not_found）
   */
  async search(keyword: string): Promise<ProductVo> {
    for (const searcher of this.deps.productSearchers) {
      const product = await searcher.searchFirst(keyword);
      if (product) return product;
    }
    throw new NotFoundError('product_not_found');
  }

  /**
   * 商品情報をアイテムに紐付けます（取得し直したときは上書きします。トランザクションの中で呼びます）。
   *
   * @param item - アイテム
   * @param product - 商品
   * @param now - 現在の日時
   */
  link(item: Item, product: ProductVo, now: Date): Promise<void> {
    return this.deps.itemProducts.save(new ItemProduct({ ...product, itemId: item.requiredId, fetchedAt: now }));
  }

  /**
   * 紐付けた商品情報を消します（トランザクションの中で呼びます）。
   *
   * @param item - アイテム
   * @throws NotFoundError 紐付けていないとき
   */
  async unlink(item: Item): Promise<void> {
    const condition = new ItemProductCondition({ itemId: item.requiredId });
    if (!(await this.deps.itemProducts.findById(condition))) throw new NotFoundError();
    await this.deps.itemProducts.deleteByCondition(condition);
  }
}

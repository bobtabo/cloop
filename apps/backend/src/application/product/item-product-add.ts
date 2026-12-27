/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ItemDetailVo } from '../../domain/item/valueobject/item-detail-vo';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { ItemService } from '../item/item-service';
import type { ItemProductAddDto } from './dto/item-product-add-dto';
import type { ProductService } from './product-service';

/**
 * 商品情報を検索・連携する UseCase クラスです（#5・#35。同期）。
 *
 * アイテムの登録済みの情報で検索し、1 件目の商品を紐付けて、アイテム名・ブランドを上書きします（楽観排他ロック）。
 * 外部 API はトランザクションの外で呼び、失敗・該当なしのときはアイテムを変更しません（#32・#33）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemProductAdd {
  /**
   * コンストラクタです。
   *
   * @param items - アイテムの Service
   * @param products - 商品情報連携の Service
   * @param transactions - トランザクションの実行
   */
  constructor(
    private readonly items: ItemService,
    private readonly products: ProductService,
    private readonly transactions: TransactionRunner,
  ) {}

  /**
   * 商品を検索してアイテムに紐付けます。
   *
   * @param dto - 入力の DTO
   * @returns 商品情報を反映したアイテムの詳細
   * @throws NotFoundError アイテムが無い・該当する商品が無いとき（product_not_found）
   * @throws ConflictError version が違うとき
   * @throws ExternalServiceError 外部サービスの失敗（503）・呼び出しの制限の超過（429）
   */
  async execute(dto: ItemProductAddDto): Promise<ItemDetailVo> {
    const item = await this.items.findItem(dto.userId, dto.itemId);
    const product = await this.products.search(this.products.keyword(item));
    const now = this.items.now();
    await this.transactions.run(async () => {
      item.applyProduct(product, now);
      await this.items.updateItem(item, dto.version);
      await this.products.link(item, product, now);
    });
    return this.items.toDetailVo(await this.items.findItem(dto.userId, dto.itemId));
  }
}

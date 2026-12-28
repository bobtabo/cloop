/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { ItemService } from '../item/item-service';
import type { ItemProductDeleteDto } from './dto/item-product-delete-dto';
import type { ProductService } from './product-service';

/**
 * 商品情報の連携を解除する UseCase クラスです（楽観排他ロック、上書きしたアイテム名・ブランドは元に戻しません、#5）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemProductDelete {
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
   * 商品情報の連携を解除します。
   *
   * @param dto - 入力の DTO
   * @throws NotFoundError アイテムが無い・紐付けていないとき
   * @throws ConflictError version が違うとき
   */
  async execute(dto: ItemProductDeleteDto): Promise<void> {
    const item = await this.items.findItem(dto.userId, dto.itemId);
    await this.transactions.run(async () => {
      item.touch(this.items.now());
      await this.items.updateItem(item, dto.version);
      await this.products.unlink(item);
    });
  }
}

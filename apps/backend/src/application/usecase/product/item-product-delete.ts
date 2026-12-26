import type { TransactionRunner } from '../../../support/database/transaction-runner';
import type { ItemService } from '../item/item-service';
import type { ItemProductDeleteDto } from './dto/item-product-delete-dto';
import type { ProductService } from './product-service';

/** 商品情報の連携の解除（楽観排他ロック。上書きしたアイテム名・ブランドは元に戻さない。#5）。 */
export class ItemProductDelete {
  constructor(
    private readonly items: ItemService,
    private readonly products: ProductService,
    private readonly transactions: TransactionRunner,
  ) {}

  async execute(dto: ItemProductDeleteDto): Promise<void> {
    const item = await this.items.findItem(dto.userId, dto.itemId);
    await this.transactions.run(async () => {
      item.touch(this.items.now());
      await this.items.updateItem(item, dto.version);
      await this.products.unlink(item);
    });
  }
}

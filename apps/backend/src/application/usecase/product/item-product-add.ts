import type { ItemDetailVo } from '../../../domain/item/valueobject/item-detail-vo';
import type { TransactionRunner } from '../../../support/database/transaction-runner';
import type { ItemService } from '../item/item-service';
import type { ItemProductAddDto } from './dto/item-product-add-dto';
import type { ProductService } from './product-service';

/**
 * 商品情報の検索・連携（#5・#35。同期）。
 * アイテムの登録済みの情報で検索し、1 件目の商品を紐付けて、アイテム名・ブランドを上書きする（楽観排他ロック）。
 * 外部 API はトランザクションの外で呼び、失敗・該当なしのときはアイテムを変更しない（#32・#33）。
 */
export class ItemProductAdd {
  constructor(
    private readonly items: ItemService,
    private readonly products: ProductService,
    private readonly transactions: TransactionRunner,
  ) {}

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

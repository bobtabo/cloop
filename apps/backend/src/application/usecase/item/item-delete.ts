import type { ItemDeleteDto } from './dto/item-delete-dto';
import type { ItemService } from './item-service';

/** アイテムの削除（論理削除・楽観排他ロック。着用履歴からは削除後も参照する。画像のファイルも残す）。 */
export class ItemDelete {
  constructor(private readonly service: ItemService) {}

  async execute(dto: ItemDeleteDto): Promise<void> {
    const item = await this.service.findItem(dto.userId, dto.itemId);
    item.softDelete(this.service.now());
    await this.service.updateItem(item, dto.version);
  }
}

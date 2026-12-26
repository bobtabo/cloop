import type { ItemFavoriteDto } from './dto/item-favorite-dto';
import type { ItemService } from './item-service';

/** お気に入りの登録・解除（同じ値を何度送っても結果は変わらない。version は確かめない。#32）。 */
export class ItemFavorite {
  constructor(private readonly service: ItemService) {}

  async execute(dto: ItemFavoriteDto): Promise<void> {
    const item = await this.service.findItem(dto.userId, dto.itemId);
    item.isFavorite = dto.isFavorite;
    await this.service.updateFavorite(item);
  }
}

import type { ItemDetailVo } from '../../../domain/item/valueobject/item-detail-vo';
import type { ItemDetailDto } from './dto/item-detail-dto';
import type { ItemService } from './item-service';

/** アイテムの詳細。無い・ほかのユーザーの・論理削除済みは 404（#29）。 */
export class ItemDetail {
  constructor(private readonly service: ItemService) {}

  async execute(dto: ItemDetailDto): Promise<ItemDetailVo> {
    return this.service.toDetailVo(await this.service.findItem(dto.userId, dto.itemId));
  }
}

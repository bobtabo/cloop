import type { ItemListVo } from '../../../domain/item/valueobject/item-list-vo';
import type { ItemListDto } from './dto/item-list-dto';
import type { ItemService } from './item-service';

/** アイテムの一覧・検索（#32・#41）。論理削除済みは含めない。続きはカーソルで読む。 */
export class ItemList {
  constructor(private readonly service: ItemService) {}

  async execute(dto: ItemListDto): Promise<ItemListVo> {
    const condition = this.service.toCondition(dto);
    const rows = await this.service.findItems(condition);
    return this.service.toListVo(rows, condition);
  }
}

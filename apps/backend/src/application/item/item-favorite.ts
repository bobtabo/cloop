/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ItemFavoriteDto } from './dto/item-favorite-dto';
import type { ItemService } from './item-service';

/**
 * お気に入りを登録・解除する UseCase クラスです（同じ値を何度送っても結果は変わりません、version は確かめません、#32）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemFavorite {
  /**
   * コンストラクタです。
   *
   * @param service - アイテムの Service
   */
  constructor(private readonly service: ItemService) {}

  /**
   * お気に入りを登録・解除します。
   *
   * @param dto - 入力の DTO
   * @throws NotFoundError アイテムが無いとき
   */
  async execute(dto: ItemFavoriteDto): Promise<void> {
    const item = await this.service.findItem(dto.userId, dto.itemId);
    item.isFavorite = dto.isFavorite;
    await this.service.updateFavorite(item);
  }
}

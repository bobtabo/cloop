/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ItemDeleteDto } from './dto/item-delete-dto';
import type { ItemService } from './item-service';

/**
 * アイテムを削除する UseCase クラスです（論理削除・楽観排他ロック。着用履歴からは削除後も参照します。画像のファイルも残します）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemDelete {
  /**
   * コンストラクタです。
   *
   * @param service - アイテムの Service
   */
  constructor(private readonly service: ItemService) {}

  /**
   * アイテムを論理削除します。
   *
   * @param dto - 入力の DTO
   * @throws NotFoundError アイテムが無いとき
   * @throws ConflictError version が違うとき
   */
  async execute(dto: ItemDeleteDto): Promise<void> {
    const item = await this.service.findItem(dto.userId, dto.itemId);
    item.softDelete(this.service.now());
    await this.service.updateItem(item, dto.version);
  }
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ItemDetailVo } from '../../domain/item/valueobject/item-detail-vo';
import type { ItemDetailDto } from './dto/item-detail-dto';
import type { ItemService } from './item-service';

/**
 * アイテムの詳細を返す UseCase クラスです。
 * 無い・ほかのユーザーの・論理削除済みは 404 にします（#29）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemDetail {
  /**
   * コンストラクタです。
   *
   * @param service - アイテムの Service
   */
  constructor(private readonly service: ItemService) {}

  /**
   * アイテムの詳細を返します。
   *
   * @param dto - 入力の DTO
   * @returns アイテムの詳細
   * @throws NotFoundError アイテムが無いとき
   */
  async execute(dto: ItemDetailDto): Promise<ItemDetailVo> {
    return this.service.toDetailVo(await this.service.findItem(dto.userId, dto.itemId));
  }
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ItemListVo } from '../../domain/item/valueobject/item-list-vo';
import type { ItemListDto } from './dto/item-list-dto';
import type { ItemService } from './item-service';

/**
 * アイテムを一覧・検索する UseCase クラスです（#32・#41）。
 * 論理削除済みは含めません。
 * 続きはカーソルで読みます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemList {
  /**
   * コンストラクタです。
   *
   * @param service - アイテムの Service
   */
  constructor(private readonly service: ItemService) {}

  /**
   * アイテムの一覧の 1 ページを返します。
   *
   * @param dto - 入力の DTO
   * @returns アイテムの一覧の 1 ページ
   * @throws ValidationError カーソルの形・条件が違うとき
   */
  async execute(dto: ItemListDto): Promise<ItemListVo> {
    const condition = this.service.toCondition(dto);
    const rows = await this.service.findItems(condition);
    return this.service.toListVo(rows, condition);
  }
}

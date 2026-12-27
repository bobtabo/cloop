/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ValidationError } from '../../support/errors/validation-error';
import { Item } from '../../domain/item/entity/item';
import type { ItemDetailVo } from '../../domain/item/valueobject/item-detail-vo';
import type { Logger } from '../../support/logging/logger';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { ItemAddDto } from './dto/item-add-dto';
import type { ItemService } from './item-service';

/**
 * アイテムを一括登録する UseCase クラスです（#32・#33）。確認・編集した複数のアイテムを、1 つのトランザクションで登録します。
 *
 * - 1 件でも検証に失敗したら、全件を登録しません
 * - 一時領域の画像（本人のもの・期限内）が無ければ 400（image_not_found）にします
 * - 同じ画像を複数のアイテムに使うのは違反です（各アイテムの中の重複は形式の検証で弾きます）
 *
 * 画像は先に保存領域に移します（S3 はトランザクションに入りません）。登録に失敗したら、移した画像を消します。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemAdd {
  /**
   * コンストラクタです。
   *
   * @param service - アイテムの Service
   * @param transactions - トランザクションの実行
   * @param logger - ロガー
   */
  constructor(
    private readonly service: ItemService,
    private readonly transactions: TransactionRunner,
    private readonly logger: Logger,
  ) {}

  /**
   * アイテムを一括登録します。
   *
   * @param dto - 入力の DTO
   * @returns 登録したアイテムの詳細
   * @throws ValidationError 購入日・画像の重複が違反のとき
   * @throws BusinessRuleError 一時領域の画像が無いとき（image_not_found）
   */
  async execute(dto: ItemAddDto): Promise<ItemDetailVo[]> {
    const now = this.service.now();
    const seen = new Set<string>();
    dto.items.forEach((input, index) => {
      this.service.assertPurchaseDate(input, `items[${index}].purchase_date`, now);
      input.imageKeys.forEach((key, position) => {
        if (seen.has(key)) {
          throw new ValidationError([{ field: `items[${index}].image_keys[${position}]`, code: 'duplicated' }]);
        }
        seen.add(key);
      });
    });

    const promoted: string[] = [];
    let created: ItemDetailVo[];
    try {
      const storageKeys: string[][] = [];
      for (const input of dto.items) {
        storageKeys.push(await this.service.promoteImages(dto.userId, input.imageKeys, promoted));
      }
      // 応答の詳細（署名付き URL を含む）もトランザクションの中で作る
      // （確定した後に失敗すると、冪等キーが外れ、再送で二重に登録されるため）
      created = await this.transactions.run(async () => {
        const details: ItemDetailVo[] = [];
        for (const [index, { imageKeys: _imageKeys, ...attributes }] of dto.items.entries()) {
          const item = await this.service.createItem(Item.create(dto.userId, attributes, now));
          await this.service.addImages(item, storageKeys[index]!, now);
          details.push(await this.service.toDetailVo(item));
        }
        return details;
      });
    } catch (error) {
      // 登録できなかったら、保存領域に移した画像は使われないため消す
      await this.service.discardPromoted(promoted);
      throw error;
    }
    this.logger.info('items_created', { count: created.length, image_count: promoted.length });
    return created;
  }
}

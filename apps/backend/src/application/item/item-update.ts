/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { ItemUpdateDto } from './dto/item-update-dto';
import type { ItemService } from './item-service';

/**
 * アイテムを編集する UseCase クラスです（#32）。
 * 属性と画像（追加・削除・並び替え）を、楽観排他ロックで更新します。
 * - 送られなかった既存の画像は削除します。
 *   ファイルは、着用履歴から参照されていなければ消します（#24）
 * - そのアイテムの画像でない ID は 400（image_not_found）にします
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemUpdate {
  /**
   * コンストラクタです。
   *
   * @param service - アイテムの Service
   * @param transactions - トランザクションの実行
   */
  constructor(
    private readonly service: ItemService,
    private readonly transactions: TransactionRunner,
  ) {}

  /**
   * アイテムを編集します。
   *
   * @param dto - 入力の DTO
   * @throws ValidationError 購入日が今日より後のとき
   * @throws NotFoundError アイテムが無いとき
   * @throws ConflictError version が違うとき
   * @throws BusinessRuleError 画像が無い・そのアイテムの画像でないとき（image_not_found）
   */
  async execute(dto: ItemUpdateDto): Promise<void> {
    const now = this.service.now();
    this.service.assertPurchaseDate(dto.attributes, 'purchase_date', now);
    // 先に存在を確かめる（無いアイテムのために画像を移さない）
    const item = await this.service.findItem(dto.userId, dto.itemId);

    const newKeys = dto.images.flatMap((image) => ('imageKey' in image ? [image.imageKey] : []));
    const promoted: string[] = [];
    let removedKeys: string[];
    try {
      const storageKeys = await this.service.promoteImages(dto.userId, newKeys, promoted);
      const storageKeyOf = new Map(newKeys.map((key, index) => [key, storageKeys[index]!]));
      removedKeys = await this.transactions.run(async () => {
        item.changeAttributes(dto.attributes, now);
        await this.service.updateItem(item, dto.version);
        return this.service.replaceImages(item, dto.images, (key) => storageKeyOf.get(key)!, now);
      });
    } catch (error) {
      await this.service.discardPromoted(promoted);
      throw error;
    }
    await this.service.deleteUnreferencedImages(dto.userId, removedKeys);
  }
}

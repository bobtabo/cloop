/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { WearRecordDeleteDto } from './dto/wear-record-delete-dto';
import type { WearRecordService } from './wear-record-service';

/**
 * 着用履歴を物理削除する UseCase クラスです（#3「着用履歴削除」）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordDelete {
  /**
   * コンストラクタです。
   *
   * @param service - 着用履歴の Service
   */
  constructor(private readonly service: WearRecordService) {}

  /**
   * 着用履歴（と着用したアイテム）を消し、どこからも参照されなくなった画像を保存先から消します。
   *
   * @param dto - 入力の DTO
   * @throws NotFoundError 無い・ほかのユーザーの着用履歴のとき
   * @throws ConflictError version が違うとき
   */
  async execute(dto: WearRecordDeleteDto): Promise<void> {
    const record = await this.service.findRecord(dto.userId, dto.wearRecordId);
    const recorded = await this.service.findItems(record);
    await this.service.deleteRecord(record, dto.version);
    await this.service.deleteUnreferencedImages(
      dto.userId,
      recorded.flatMap((item) => (item.itemImageKey === null ? [] : [item.itemImageKey])),
    );
  }
}

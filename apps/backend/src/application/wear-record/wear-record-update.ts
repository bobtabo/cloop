/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { WearRecordUpdateDto } from './dto/wear-record-update-dto';
import type { WearRecordService } from './wear-record-service';

/**
 * 着用履歴の着用情報を訂正する UseCase クラスです（#3「着用履歴編集」）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordUpdate {
  /**
   * コンストラクタです。
   *
   * @param service - 着用履歴の Service
   * @param transactions - トランザクションの実行
   */
  constructor(
    private readonly service: WearRecordService,
    private readonly transactions: TransactionRunner,
  ) {}

  /**
   * 着用日・活動地域・着用シーン・着用したアイテムを訂正します。
   *
   * 着用日・活動地域を変えたときは、気象の観測値をトランザクションの外で取得し直します（取得できなければ null）。
   * すでに記録しているアイテムは記録した時点の値のまま残し、新しく足すアイテムは保有中のアイテムに限ります。
   *
   * @param dto - 入力の DTO
   * @throws NotFoundError 無い・ほかのユーザーの着用履歴のとき
   * @throws ConflictError version が違うとき
   * @throws BusinessRuleError 着用日が今日より後（date_out_of_range）・保有中でないアイテムを足した（invalid_item）とき
   */
  async execute(dto: WearRecordUpdateDto): Promise<void> {
    const { service } = this;
    // ほかのユーザーの着用履歴は、入力の誤りより先に 404 にする
    const record = await service.findRecord(dto.userId, dto.wearRecordId);
    service.assertWornOn(dto.input.wornOn);
    const reobserve = record.isWeatherChangedBy(dto.input);
    const observation = reobserve ? await service.observe(dto.input.region, dto.input.wornOn) : undefined;
    record.changeRecord({ ...dto.input }, service.now());
    if (observation !== undefined) record.observe(observation);
    const recorded = await this.transactions.run(async () => {
      const snapshot = await service.snapshotItems(dto.userId, dto.itemIds, record);
      await service.updateRecord(record, dto.version);
      await service.replaceItems(record, snapshot.snapshots);
      return snapshot.recorded;
    });
    const kept = new Set(dto.itemIds);
    await service.deleteUnreferencedImages(
      dto.userId,
      recorded.flatMap((item) => (!kept.has(item.itemId) && item.itemImageKey !== null ? [item.itemImageKey] : [])),
    );
  }
}

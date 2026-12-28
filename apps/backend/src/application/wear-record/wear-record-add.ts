/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { WearRecord } from '../../domain/wear-record/entity/wear-record';
import type { WearRecordDetailVo } from '../../domain/wear-record/valueobject/wear-record-detail-vo';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { WearRecordAddDto } from './dto/wear-record-add-dto';
import type { WearRecordService } from './wear-record-service';

/**
 * 着用履歴（と評価）を登録する UseCase クラスです（#3「着用履歴登録」）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordAdd {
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
   * 着用履歴を登録します。
   * 気象の観測値はトランザクションの外で取得し、取得できなくても登録します。
   * 記録するアイテム（その時点の代表画像）は、トランザクションの中で読みます。
   *
   * @param dto - 入力の DTO
   * @returns 登録した着用履歴
   * @throws BusinessRuleError 着用日が今日より後（date_out_of_range）・保有中でないアイテムを指定した（invalid_item）とき
   */
  async execute(dto: WearRecordAddDto): Promise<WearRecordDetailVo> {
    const { service } = this;
    service.assertWornOn(dto.input.wornOn);
    const observation = await service.observe(dto.input.region, dto.input.wornOn);
    const record = WearRecord.create(dto.userId, { ...dto.input }, { ...dto.evaluation }, service.now());
    record.observe(observation);
    // 応答の詳細（署名付き URL を含む）もトランザクションの中で作る（確定した後に失敗すると、再送で二重に登録されるため）
    return this.transactions.run(async () => {
      const { snapshots } = await service.snapshotItems(dto.userId, dto.itemIds, null);
      const created = await service.createRecord(record);
      await service.replaceItems(created, snapshots);
      return service.toDetailVo(created);
    });
  }
}

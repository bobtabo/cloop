/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { WearRecordEvaluationUpdateDto } from './dto/wear-record-evaluation-update-dto';
import type { WearRecordService } from './wear-record-service';

/**
 * 着用時の評価を登録・編集する UseCase クラスです（#3「着用時の評価登録」）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordEvaluationUpdate {
  /**
   * コンストラクタです。
   *
   * @param service - 着用履歴の Service
   */
  constructor(private readonly service: WearRecordService) {}

  /**
   * 体感・満足度・メモを保存します（楽観排他ロック）。
   *
   * @param dto - 入力の DTO
   * @throws NotFoundError 無い・ほかのユーザーの着用履歴のとき
   * @throws ConflictError version が違うとき
   */
  async execute(dto: WearRecordEvaluationUpdateDto): Promise<void> {
    const record = await this.service.findRecord(dto.userId, dto.wearRecordId);
    record.evaluate({ ...dto.evaluation }, this.service.now());
    await this.service.updateRecord(record, dto.version);
  }
}

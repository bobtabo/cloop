/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { WearRecordDetailVo } from '../../domain/wear-record/valueobject/wear-record-detail-vo';
import type { WearRecordDetailDto } from './dto/wear-record-detail-dto';
import type { WearRecordService } from './wear-record-service';

/**
 * 着用履歴の詳細を返す UseCase クラスです（#3「着用履歴詳細」）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordDetail {
  /**
   * コンストラクタです。
   *
   * @param service - 着用履歴の Service
   */
  constructor(private readonly service: WearRecordService) {}

  /**
   * 本人の着用履歴を返します。
   *
   * @param dto - 入力の DTO
   * @returns 着用履歴
   * @throws NotFoundError 無い・ほかのユーザーの着用履歴のとき
   */
  async execute(dto: WearRecordDetailDto): Promise<WearRecordDetailVo> {
    return this.service.toDetailVo(await this.service.findRecord(dto.userId, dto.wearRecordId));
  }
}

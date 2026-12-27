/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { WearRecordListVo } from '../../domain/wear-record/valueobject/wear-record-list-vo';
import type { WearRecordListDto } from './dto/wear-record-list-dto';
import type { WearRecordService } from './wear-record-service';

/**
 * 着用履歴を一覧・検索する UseCase クラスです（#3「着用履歴一覧」「着用履歴検索」）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordList {
  /**
   * コンストラクタです。
   *
   * @param service - 着用履歴の Service
   */
  constructor(private readonly service: WearRecordService) {}

  /**
   * 条件に合う着用履歴の 1 ページを返します（カーソル方式）。
   *
   * @param dto - 入力の DTO
   * @returns 一覧の 1 ページ
   * @throws ValidationError カーソルが読めないとき
   */
  async execute(dto: WearRecordListDto): Promise<WearRecordListVo> {
    const condition = this.service.toCondition(dto);
    return this.service.toListVo(await this.service.findRecords(condition), condition);
  }
}

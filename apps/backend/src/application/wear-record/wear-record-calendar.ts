/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { WearCalendarDayVo } from '../../domain/wear-record/valueobject/wear-calendar-day-vo';
import type { WearRecordCalendarDto } from './dto/wear-record-calendar-dto';
import type { WearRecordService } from './wear-record-service';

/**
 * 月の着用履歴を日ごとに返す UseCase クラスです（#3「カレンダー表示」）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordCalendar {
  /**
   * コンストラクタです。
   *
   * @param service - 着用履歴の Service
   */
  constructor(private readonly service: WearRecordService) {}

  /**
   * 月の着用履歴を、日ごとにまとめて返します。
   *
   * @param dto - 入力の DTO
   * @returns 着用履歴のある日の一覧
   * @throws ValidationError 月が正しくないとき
   */
  execute(dto: WearRecordCalendarDto): Promise<WearCalendarDayVo[]> {
    return this.service.calendar(dto.userId, dto.month);
  }
}

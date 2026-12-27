/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { toJstDateTime } from '@cloop/shared';

import type { WearCalendarDayVo } from '../../domain/wear-record/valueobject/wear-calendar-day-vo';
import type { WearRecordDetailVo } from '../../domain/wear-record/valueobject/wear-record-detail-vo';
import type { WearRecordListVo } from '../../domain/wear-record/valueobject/wear-record-list-vo';
import { toSnakeCase } from '../../support/mappers/case';

/**
 * 着用履歴の値オブジェクトを、API の形（スネークケース・日本時間の日時）にする Response クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordResponse {
  /**
   * 着用履歴を API の形にします。
   *
   * @param vo - 着用履歴
   * @returns API の形の着用履歴
   */
  static detail(vo: WearRecordDetailVo) {
    return toSnakeCase(vo, { formatDate: toJstDateTime });
  }

  /**
   * 着用履歴の一覧の 1 ページを API の形にします。
   *
   * @param vo - 一覧の 1 ページ
   * @returns API の形の一覧
   */
  static list(vo: WearRecordListVo) {
    return toSnakeCase(vo, { formatDate: toJstDateTime });
  }

  /**
   * カレンダーの日ごとの着用履歴を API の形にします。
   *
   * @param days - 着用履歴のある日の一覧
   * @returns API の形のカレンダー
   */
  static calendar(days: readonly WearCalendarDayVo[]) {
    return { data: toSnakeCase(days, { formatDate: toJstDateTime }) };
  }
}

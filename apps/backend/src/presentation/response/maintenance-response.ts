/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { toJstDateTime } from '@cloop/shared';

import type { MaintenanceListVo } from '../../domain/maintenance/valueobject/maintenance-list-vo';
import type { MaintenanceNoticeVo } from '../../domain/maintenance/valueobject/maintenance-notice-vo';
import type { MaintenanceVo } from '../../domain/maintenance/valueobject/maintenance-vo';
import { toSnakeCase } from '../../support/mappers/case';
import { PagerResponse } from './pager-response';

/**
 * メンテナンスの Response クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MaintenanceResponse {
  /**
   * メンテナンスを、API の形にします。
   *
   * @param vo - メンテナンス
   * @returns 応答の本文
   */
  static maintenance(vo: MaintenanceVo) {
    return toSnakeCase(vo, { formatDate: toJstDateTime });
  }

  /**
   * メンテナンスの一覧の 1 ページを、API の形にします。
   *
   * @param vo - メンテナンスの一覧の 1 ページ
   * @returns 応答の本文
   */
  static list(vo: MaintenanceListVo) {
    return {
      running: vo.running === null ? null : MaintenanceResponse.maintenance(vo.running),
      data: vo.maintenances.map((maintenance) => MaintenanceResponse.maintenance(maintenance)),
      pager: PagerResponse.of(vo),
    };
  }

  /**
   * メンテナンス中の応答（503）の本文を作ります。
   *
   * @param vo - メンテナンス中の知らせ
   * @returns 応答の本文
   */
  static underMaintenance(vo: MaintenanceNoticeVo) {
    return { message: 'under_maintenance', maintenance: toSnakeCase(vo, { formatDate: toJstDateTime }) };
  }
}

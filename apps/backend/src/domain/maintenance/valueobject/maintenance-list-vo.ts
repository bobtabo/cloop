/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { assign } from '../../../support/mappers/assign';
import type { MaintenanceVo } from './maintenance-vo';

/**
 * メンテナンスの一覧（予約と履歴）の 1 ページの値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MaintenanceListVo {
  /** いまメンテナンス中のもの（無ければ null）。 */
  readonly running!: MaintenanceVo | null;
  /** そのページのメンテナンス（開始の新しい順）。 */
  readonly maintenances!: readonly MaintenanceVo[];
  readonly total!: number;
  readonly page!: number;
  readonly limit!: number;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<MaintenanceListVo, never>) {
    assign(this, fields);
  }
}

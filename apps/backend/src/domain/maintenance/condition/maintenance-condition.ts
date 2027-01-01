/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { assign } from '../../../support/mappers/assign';
import type { MaintenanceFields } from '../entity/maintenance';

/**
 * メンテナンス（maintenances）の検索条件クラスです。
 * エンティティと同じ項目を持ち、指定した項目（null 以外）で絞ります。
 * 終わっていないもの・メンテナンス中のものの絞り込みと、一覧のページ（`limit`・`page`）も持ちます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MaintenanceCondition {
  readonly id: number | null = null;
  readonly startAt: Date | null = null;
  readonly endAt: Date | null = null;
  readonly endedAt: Date | null = null;
  readonly cancelledAt: Date | null = null;
  readonly message: string | null = null;
  readonly createdStaffId: number | null = null;
  readonly createdAt: Date | null = null;
  readonly updatedAt: Date | null = null;
  /** この日時に終わっていない（取り消し・解除・終了の予定を過ぎていない）ものだけ。 */
  readonly openAt: Date | null = null;
  /** この日時にメンテナンス中のものだけ。 */
  readonly runningAt: Date | null = null;
  /** 1 ページの件数（null はすべて）。 */
  readonly limit: number | null = null;
  /** ページ番号（1 から）。 */
  readonly page: number | null = null;
  /** 行をロックするか（期間の重なりを確かめるとき）。 */
  readonly forUpdate: boolean = false;

  /**
   * コンストラクタです。
   *
   * @param fields - 指定する条件の値
   */
  constructor(
    fields: Partial<
      MaintenanceFields & { openAt: Date; runningAt: Date; limit: number; page: number; forUpdate: boolean }
    > = {},
  ) {
    assign(this, fields);
  }
}

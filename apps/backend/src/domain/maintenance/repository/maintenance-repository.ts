/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { MaintenanceCondition } from '../condition/maintenance-condition';
import type { Maintenance } from '../entity/maintenance';

/**
 * メンテナンス（maintenances）の Repository インターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface MaintenanceRepository {
  /**
   * メンテナンスを 1 件、行をロックして取得します（トランザクションの中で呼びます）。
   *
   * @param condition - 検索条件
   * @returns メンテナンス。
   * 無ければ null
   */
  lockById(condition: MaintenanceCondition): Promise<Maintenance | null>;

  /**
   * 条件に合うメンテナンスを、開始の新しい順に取得します（`limit`・`page` があれば、そのページだけ）。
   *
   * @param condition - 検索条件
   * @returns メンテナンスの一覧
   */
  findByCondition(condition: MaintenanceCondition): Promise<Maintenance[]>;

  /**
   * 条件に合うメンテナンスの件数を返します（`limit`・`page` は使いません）。
   *
   * @param condition - 検索条件
   * @returns 件数
   */
  countByCondition(condition: MaintenanceCondition): Promise<number>;

  /**
   * メンテナンスを登録します。
   *
   * @param maintenance - 登録するメンテナンス
   * @returns ID の入ったメンテナンス
   */
  create(maintenance: Maintenance): Promise<Maintenance>;

  /**
   * メンテナンスを更新します（解除・取り消し）。
   *
   * @param maintenance - 更新するメンテナンス
   */
  update(maintenance: Maintenance): Promise<void>;
}

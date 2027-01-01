/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { MaintenanceStatus } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { Maintenance } from '../entity/maintenance';

/**
 * 管理サイトに出すメンテナンスの値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MaintenanceVo {
  readonly id!: number;
  readonly status!: MaintenanceStatus;
  readonly startAt!: Date;
  readonly endAt!: Date | null;
  /** 実際に終わった日時（終わっていなければ null）。 */
  readonly endedAt!: Date | null;
  readonly message!: string;
  /** 開始・予約した管理サイトのアカウントの名前。 */
  readonly createdBy!: string;
  readonly createdAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<MaintenanceVo, never>) {
    assign(this, fields);
  }

  /**
   * メンテナンスから、今の状態で作ります。
   *
   * @param maintenance - メンテナンス
   * @param now - 現在の日時
   * @param createdBy - 開始・予約した管理サイトのアカウントの名前
   * @returns 値オブジェクト
   */
  static of(maintenance: Maintenance, now: Date, createdBy: string): MaintenanceVo {
    return new MaintenanceVo({
      ...maintenance,
      id: maintenance.requiredId,
      status: maintenance.statusAt(now),
      endedAt: maintenance.endedAtOf(now),
      createdBy,
    });
  }
}

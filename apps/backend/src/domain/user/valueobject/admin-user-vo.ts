/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Lifestyle, Provider, Region, TemperatureTendency, UserStatus } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';

/** 連携しているプロバイダー（管理サイトに出す項目だけ）。 */
export type AdminUserProvider = {
  provider: Provider;
  email: string | null;
  lastLoginAt: Date | null;
};

/** 利用停止の記録（利用停止中のとき、最後の利用停止の記録から作る）。 */
export type AdminUserSuspension = {
  reason: string;
  suspendedAt: Date;
  /** 利用停止にした管理サイトのアカウントの名前。 */
  staffName: string;
};

/**
 * 管理サイトに出す利用者の値オブジェクトクラスです。
 * クローゼット・着用履歴の内容は持ちません。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminUserVo {
  readonly id!: number;
  readonly providers!: readonly AdminUserProvider[];
  readonly region!: Region | null;
  readonly status!: UserStatus;
  readonly createdAt!: Date;
  /** 連携しているプロバイダーの、最後のログインの日時。 */
  readonly lastLoginAt!: Date | null;
  /** 詳細だけ（一覧は undefined）。 */
  readonly temperatureTendency?: TemperatureTendency;
  /** 詳細だけ（一覧は undefined）。 */
  readonly lifestyle?: Lifestyle | null;
  /** 詳細だけ（一覧は undefined、利用中は null）。 */
  readonly suspension?: AdminUserSuspension | null;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<AdminUserVo, never>) {
    assign(this, fields);
  }
}

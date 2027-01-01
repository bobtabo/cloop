/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Lifestyle, Region, TemperatureTendency } from '@cloop/shared';

import type { UserSettingFields } from '../entity/user-setting';
import { assign } from '../../../support/mappers/assign';

/**
 * 利用設定（user_settings）の検索条件クラスです。
 * エンティティと同じ項目を持ち、指定した項目（null 以外）で絞ります。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserSettingCondition {
  readonly userId: number | null = null;
  readonly region: Region | null = null;
  readonly temperatureTendency: TemperatureTendency | null = null;
  readonly lifestyle: Lifestyle | null = null;
  readonly version: number | null = null;
  readonly updatedAt: Date | null = null;

  /** 複数のユーザー ID のどれか（管理サイトの一覧で、まとめて読む）。 */
  readonly userIds: readonly number[] | null = null;

  /**
   * コンストラクタです。
   *
   * @param fields - 指定する条件の値
   */
  constructor(fields: Partial<UserSettingFields & { userIds: readonly number[] }> = {}) {
    assign(this, fields);
  }
}

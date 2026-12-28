/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Lifestyle, Region, TemperatureTendency } from '@cloop/shared';
import { assign } from '../../../support/mappers/assign';

/** 利用設定の変更（活動地域は必須）。 */
export type UserSettingChange = {
  region: Region;
  temperatureTendency: TemperatureTendency;
  lifestyle: Lifestyle | null;
};

/** 利用設定の列（user_settings）。 */
export type UserSettingFields = {
  userId: number;
  /** 未設定を許す（初回登録の直後）。 */
  region: Region | null;
  temperatureTendency: TemperatureTendency;
  lifestyle: Lifestyle | null;
  version: number;
  updatedAt: Date;
};

/** 初回登録の体感の傾向（普通）。 */
const INITIAL_TEMPERATURE_TENDENCY: TemperatureTendency = 'normal';

/**
 * 利用設定（user_settings の 1 行、ユーザーと 1 対 1）のエンティティクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserSetting {
  userId!: number;
  region!: Region | null;
  temperatureTendency!: TemperatureTendency;
  lifestyle!: Lifestyle | null;
  version!: number;
  updatedAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 列の値
   */
  constructor(fields: UserSettingFields) {
    assign(this, fields);
  }

  /**
   * 初回登録の利用設定（体感の傾向は「普通」、活動地域・ライフスタイルは未設定）を作ります。
   *
   * @param userId - ユーザー ID
   * @param now - 現在の日時
   * @returns 未登録の利用設定
   */
  static initial(userId: number, now: Date): UserSetting {
    return new UserSetting({
      userId,
      region: null,
      temperatureTendency: INITIAL_TEMPERATURE_TENDENCY,
      lifestyle: null,
      version: 0,
      updatedAt: now,
    });
  }

  /**
   * 利用設定を変えます。
   *
   * @param change - 変更後の値
   * @param now - 現在の日時
   */
  change(change: UserSettingChange, now: Date): void {
    this.region = change.region;
    this.temperatureTendency = change.temperatureTendency;
    this.lifestyle = change.lifestyle;
    this.updatedAt = now;
  }
}

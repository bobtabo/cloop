import type { Lifestyle, Region, TemperatureTendency } from '@cloop/shared';

import type { UserSettingFields } from '../entity/user-setting';
import { assign } from '../../../support/mappers/assign';

/** 利用設定（user_settings）の検索条件。エンティティと同じ項目を持ち、指定した項目（null 以外）で絞る。 */
export class UserSettingCondition {
  readonly userId: number | null = null;
  readonly region: Region | null = null;
  readonly temperatureTendency: TemperatureTendency | null = null;
  readonly lifestyle: Lifestyle | null = null;
  readonly version: number | null = null;
  readonly updatedAt: Date | null = null;

  constructor(fields: Partial<UserSettingFields> = {}) {
    assign(this, fields);
  }
}

import type { Lifestyle, Region, TemperatureTendency } from '@cloop/shared';

import type { UserSettingFields } from '../entity/user-setting';

/** 利用設定（user_settings）の検索条件。エンティティと同じ項目を持ち、指定した項目（null 以外）で絞る。 */
export class UserSettingCondition {
  readonly userId: number | null;
  readonly region: Region | null;
  readonly temperatureTendency: TemperatureTendency | null;
  readonly lifestyle: Lifestyle | null;
  readonly version: number | null;
  readonly updatedAt: Date | null;

  constructor(fields: Partial<UserSettingFields> = {}) {
    this.userId = fields.userId ?? null;
    this.region = fields.region ?? null;
    this.temperatureTendency = fields.temperatureTendency ?? null;
    this.lifestyle = fields.lifestyle ?? null;
    this.version = fields.version ?? null;
    this.updatedAt = fields.updatedAt ?? null;
  }
}

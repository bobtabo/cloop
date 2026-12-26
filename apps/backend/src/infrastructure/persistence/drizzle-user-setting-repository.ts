import { Lifestyle, Region, TemperatureTendency } from '@cloop/shared';
import { eq } from 'drizzle-orm';

import type { UserSettingCondition } from '../../domain/user/condition/user-setting-condition';
import { UserSetting } from '../../domain/user/entity/user-setting';
import type { UserSettingRepository } from '../../domain/user/repository/user-setting-repository';
import { userSettings } from '../model';
import { conditionWhere } from './condition-where';
import type { DrizzleTransactionRunner } from './database';
import { enumOf, enumOrNull } from './enum';
import { updateWithVersion } from './optimistic-lock';

type Row = typeof userSettings.$inferSelect;

const toEntity = (row: Row) =>
  new UserSetting({
    userId: row.userId,
    region: enumOrNull(Region, row.region, 'user_settings.region'),
    temperatureTendency: enumOf(TemperatureTendency, row.temperatureTendency, 'user_settings.temperature_tendency'),
    lifestyle: enumOrNull(Lifestyle, row.lifestyle, 'user_settings.lifestyle'),
    version: row.version,
    updatedAt: row.updatedAt,
  });

/** 利用設定（user_settings）の DB のリポジトリ。 */
export class DrizzleUserSettingRepository implements UserSettingRepository {
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  private get db() {
    return this.transactions.executor();
  }

  async findById(condition: UserSettingCondition): Promise<UserSetting | null> {
    const [row] = await this.db
      .select()
      .from(userSettings)
      .where(
        conditionWhere([
          [userSettings.userId, condition.userId],
          [userSettings.region, condition.region],
          [userSettings.temperatureTendency, condition.temperatureTendency],
          [userSettings.lifestyle, condition.lifestyle],
          [userSettings.version, condition.version],
          [userSettings.updatedAt, condition.updatedAt],
        ]),
      )
      .limit(1);
    return row ? toEntity(row) : null;
  }

  async create(setting: UserSetting): Promise<void> {
    await this.db.insert(userSettings).values({
      userId: setting.userId,
      region: setting.region,
      temperatureTendency: setting.temperatureTendency,
      lifestyle: setting.lifestyle,
      version: setting.version,
      updatedAt: setting.updatedAt,
    });
  }

  async update(setting: UserSetting, version: number): Promise<void> {
    await updateWithVersion(this.db, userSettings, {
      where: eq(userSettings.userId, setting.userId),
      version,
      set: {
        region: setting.region,
        temperatureTendency: setting.temperatureTendency,
        lifestyle: setting.lifestyle,
      },
    });
  }
}

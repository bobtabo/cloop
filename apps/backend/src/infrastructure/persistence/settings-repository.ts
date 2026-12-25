import { Lifestyle, Region, TemperatureTendency } from '@cloop/shared';
import { eq } from 'drizzle-orm';

import type { SettingsChange, SettingsRepository, UserSettings } from '../../domain/account';
import { userSettings } from '../model/schema';
import type { DrizzleTransactionRunner } from './database';
import { enumOf, enumOrNull } from './enum';
import { updateWithVersion } from './optimistic-lock';

/** 利用設定の DB のリポジトリ（#20）。 */
export class DrizzleSettingsRepository implements SettingsRepository {
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  async find(userId: number): Promise<UserSettings | null> {
    const [row] = await this.transactions
      .executor()
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);
    if (!row) return null;
    return {
      region: enumOrNull(Region, row.region, 'user_settings.region'),
      temperatureTendency: enumOf(TemperatureTendency, row.temperatureTendency, 'user_settings.temperature_tendency'),
      lifestyle: enumOrNull(Lifestyle, row.lifestyle, 'user_settings.lifestyle'),
      version: row.version,
    };
  }

  async update(userId: number, change: SettingsChange, version: number, now: Date): Promise<void> {
    await updateWithVersion(this.transactions.executor(), userSettings, {
      where: eq(userSettings.userId, userId),
      version,
      set: { ...change, updatedAt: now },
    });
  }
}

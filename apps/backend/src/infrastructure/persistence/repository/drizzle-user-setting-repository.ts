/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Lifestyle, Region, TemperatureTendency } from '@cloop/shared';
import { eq } from 'drizzle-orm';

import type { UserSettingCondition } from '../../../domain/user/condition/user-setting-condition';
import { UserSetting } from '../../../domain/user/entity/user-setting';
import type { UserSettingRepository } from '../../../domain/user/repository/user-setting-repository';
import { userSettings } from '../../model';
import { columnValues } from '../column-values';
import { conditionWhere } from '../condition-where';
import type { DrizzleTransactionRunner } from '../drizzle-transaction-runner';
import { enumOf, enumOrNull } from '../../../support/enums/enum-guard';
import { updateWithVersion } from '../optimistic-lock';

type Row = typeof userSettings.$inferSelect;

/**
 * 行をエンティティにします。
 *
 * @param row - user_settings の行
 * @returns 利用設定のエンティティ
 */
const toEntity = (row: Row) =>
  new UserSetting({
    ...row,
    region: enumOrNull(Region, row.region, 'user_settings.region'),
    temperatureTendency: enumOf(TemperatureTendency, row.temperatureTendency, 'user_settings.temperature_tendency'),
    lifestyle: enumOrNull(Lifestyle, row.lifestyle, 'user_settings.lifestyle'),
  });

/**
 * 利用設定（user_settings）の DB の Repository クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleUserSettingRepository implements UserSettingRepository {
  /**
   * コンストラクタです。
   *
   * @param transactions - トランザクションの実行
   */
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  /**
   * いまのクエリの投げ先を返します（トランザクションの中なら同じトランザクション）。
   *
   * @returns クエリの投げ先
   */
  private get db() {
    return this.transactions.executor();
  }

  /**
   * {@inheritDoc UserSettingRepository.findById}
   */
  async findById(condition: UserSettingCondition): Promise<UserSetting | null> {
    const [row] = await this.db.select().from(userSettings).where(conditionWhere(userSettings, condition)).limit(1);
    return row ? toEntity(row) : null;
  }

  /**
   * {@inheritDoc UserSettingRepository.findByCondition}
   */
  async findByCondition(condition: UserSettingCondition): Promise<UserSetting[]> {
    const rows = await this.db
      .select()
      .from(userSettings)
      .where(conditionWhere(userSettings, condition, { convert: { userIds: 'userId' } }));
    return rows.map(toEntity);
  }

  /**
   * {@inheritDoc UserSettingRepository.create}
   */
  async create(setting: UserSetting): Promise<void> {
    await this.db.insert(userSettings).values(columnValues(userSettings, setting, []));
  }

  /**
   * {@inheritDoc UserSettingRepository.update}
   */
  async update(setting: UserSetting, version: number): Promise<void> {
    await updateWithVersion(this.db, userSettings, {
      where: eq(userSettings.userId, setting.userId),
      version,
      // version・更新日時は updateWithVersion が入れる
      set: columnValues(userSettings, setting, ['userId', 'version', 'updatedAt']),
    });
  }
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserOperationType, UserStatus } from '@cloop/shared';

import { StaffCondition } from '../../domain/admin/condition/staff-condition';
import type { Staff } from '../../domain/admin/entity/staff';
import type { StaffRepository } from '../../domain/admin/repository/staff-repository';
import { UserCondition } from '../../domain/user/condition/user-condition';
import { UserOperationCondition } from '../../domain/user/condition/user-operation-condition';
import { UserProviderCondition } from '../../domain/user/condition/user-provider-condition';
import { UserSettingCondition } from '../../domain/user/condition/user-setting-condition';
import type { User } from '../../domain/user/entity/user';
import { UserOperation } from '../../domain/user/entity/user-operation';
import type { UserOperationRepository } from '../../domain/user/repository/user-operation-repository';
import type { UserProviderRepository } from '../../domain/user/repository/user-provider-repository';
import type { UserRepository } from '../../domain/user/repository/user-repository';
import type { UserSettingRepository } from '../../domain/user/repository/user-setting-repository';
import type { AdminUserCounts } from '../../domain/user/valueobject/admin-user-list-vo';
import { AdminUserVo } from '../../domain/user/valueobject/admin-user-vo';
import { UserOperationVo } from '../../domain/user/valueobject/user-operation-vo';
import { NotFoundError } from '../../errors/not-found-error';
import type { UserCacheCleaner } from '../../support/cache/user-cache-cleaner';
import type { Logger } from '../../support/logging/logger';

/** 管理サイトのユーザー管理の Service の依存。 */
export type AdminUserServiceDeps = {
  users: UserRepository;
  userProviders: UserProviderRepository;
  userSettings: UserSettingRepository;
  userOperations: UserOperationRepository;
  /** 操作した管理サイトのアカウント（名前を出す）。 */
  accounts: StaffRepository;
  /** 利用者のログイン状態を消す（利用停止・強制ログアウト）。 */
  sessionCache: UserCacheCleaner;
  now: () => Date;
  logger: Logger;
};

/**
 * 管理サイトのユーザー管理（スマホアプリの利用者の一覧・詳細・利用停止・強制ログアウト）の Service クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminUserService {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存
   */
  constructor(private readonly deps: AdminUserServiceDeps) {}

  /**
   * 現在の日時を返します。
   *
   * @returns 現在の日時
   */
  now(): Date {
    return this.deps.now();
  }

  /**
   * ロガーを返します。
   *
   * @returns ロガー
   */
  get logger(): Logger {
    return this.deps.logger;
  }

  /**
   * 条件に合う利用者の 1 ページと全件数を返します。
   *
   * @param condition - 検索条件（`limit`・`page` を含む）
   * @returns そのページの利用者と全件数
   */
  async list(condition: UserCondition): Promise<{ users: User[]; total: number }> {
    const [users, total] = await Promise.all([
      this.deps.users.findByCondition(condition),
      this.deps.users.countByCondition(condition),
    ]);
    return { users, total };
  }

  /**
   * キーワードで絞ったうえでの、利用状態ごとの件数を返します。
   *
   * @param keyword - キーワード（null は絞らない）
   * @returns 利用状態ごとの件数
   */
  async counts(keyword: string | null): Promise<AdminUserCounts> {
    const countOf = (status: UserStatus | null) =>
      this.deps.users.countByCondition(
        new UserCondition({ ...(keyword === null ? {} : { keyword }), ...(status === null ? {} : { status }) }),
      );
    const [all, active, suspended] = await Promise.all([countOf(null), countOf('active'), countOf('suspended')]);
    return { all, active, suspended };
  }

  /**
   * 利用者を返します。
   *
   * @param userId - ユーザー ID
   * @returns 利用者
   * @throws NotFoundError 利用者がいないとき
   */
  async findUser(userId: number): Promise<User> {
    const user = await this.deps.users.findById(new UserCondition({ id: userId }));
    if (user === null) throw new NotFoundError();
    return user;
  }

  /**
   * 利用者の行をロックして返します（トランザクションの中で呼びます）。
   *
   * @param userId - ユーザー ID
   * @returns 利用者
   * @throws NotFoundError 利用者がいないとき
   */
  async lockUser(userId: number): Promise<User> {
    const user = await this.deps.users.lockById(new UserCondition({ id: userId }));
    if (user === null) throw new NotFoundError();
    return user;
  }

  /**
   * 利用者の利用状態を保存します。
   *
   * @param user - 利用者
   */
  save(user: User): Promise<void> {
    return this.deps.users.update(user);
  }

  /**
   * 一覧に出す利用者の値オブジェクトを作ります（連携・利用設定をまとめて読む）。
   *
   * @param users - 利用者
   * @returns 値オブジェクトの一覧
   */
  async toVos(users: readonly User[]): Promise<AdminUserVo[]> {
    if (users.length === 0) return [];
    const userIds = users.map((user) => user.requiredId);
    const [providers, settings] = await Promise.all([
      this.deps.userProviders.findByCondition(new UserProviderCondition({ userIds })),
      this.deps.userSettings.findByCondition(new UserSettingCondition({ userIds })),
    ]);
    return users.map((user) => {
      const links = providers.filter((link) => link.userId === user.requiredId);
      const lastLogins = links.flatMap((link) => (link.lastLoginAt === null ? [] : [link.lastLoginAt.getTime()]));
      return new AdminUserVo({
        id: user.requiredId,
        providers: links.map((link) => ({ provider: link.provider, email: link.email, lastLoginAt: link.lastLoginAt })),
        region: settings.find((setting) => setting.userId === user.requiredId)?.region ?? null,
        status: user.status,
        createdAt: user.createdAt,
        lastLoginAt: lastLogins.length === 0 ? null : new Date(Math.max(...lastLogins)),
      });
    });
  }

  /**
   * 詳細に出す利用者の値オブジェクトを作ります（利用設定・利用停止の記録を含む）。
   *
   * @param user - 利用者
   * @returns 値オブジェクト
   */
  async toDetailVo(user: User): Promise<AdminUserVo> {
    const [[vo], setting, suspension] = await Promise.all([
      this.toVos([user]),
      this.deps.userSettings.findById(new UserSettingCondition({ userId: user.requiredId })),
      user.status === 'suspended' ? this.lastSuspension(user.requiredId) : Promise.resolve(null),
    ]);
    return new AdminUserVo({
      ...vo!,
      temperatureTendency: setting?.temperatureTendency ?? 'normal',
      lifestyle: setting?.lifestyle ?? null,
      suspension,
    });
  }

  /**
   * 最後の利用停止の記録を返します。
   *
   * @param userId - ユーザー ID
   * @returns 利用停止の記録（無ければ null）
   */
  private async lastSuspension(userId: number) {
    const [last] = await this.deps.userOperations.findByCondition(
      new UserOperationCondition({ userId, operation: 'suspended', limit: 1 }),
    );
    if (last === undefined) return null;
    const names = await this.staffNames([last.operatorStaffId]);
    return {
      reason: last.reason ?? '',
      suspendedAt: last.operatedAt,
      staffName: names.get(last.operatorStaffId) ?? '',
    };
  }

  /**
   * 利用者への操作を記録します。
   *
   * @param user - 操作された利用者
   * @param operation - 操作
   * @param operator - 操作した管理サイトのアカウント
   * @param now - 操作日時
   * @param reason - 利用停止の理由（利用停止のときだけ）
   */
  async recordOperation(
    user: User,
    operation: UserOperationType,
    operator: Staff,
    now: Date,
    reason: string | null = null,
  ): Promise<void> {
    await this.deps.userOperations.create(
      UserOperation.record(user.requiredId, operation, operator.requiredId, now, reason),
    );
    this.logger.info('user_operated', { user_id: user.requiredId, operation, operator_id: operator.requiredId });
  }

  /**
   * 利用者のすべてのログイン状態を消します（スマホアプリ・Web とも）。
   *
   * @param userId - ユーザー ID
   */
  async endSessions(userId: number): Promise<void> {
    await this.deps.sessionCache.deleteUserKeys(userId, ['session']);
  }

  /**
   * 利用者への操作の記録の 1 ページを、操作した人の名前つきで返します。
   *
   * @param condition - 検索条件（`userId`・`limit`・`page` を含む）
   * @returns そのページの記録と全件数
   */
  async listOperations(condition: UserOperationCondition): Promise<{ operations: UserOperationVo[]; total: number }> {
    const [rows, total] = await Promise.all([
      this.deps.userOperations.findByCondition(condition),
      this.deps.userOperations.countByCondition(condition),
    ]);
    const names = await this.staffNames(rows.map((row) => row.operatorStaffId));
    const operations = rows.map(
      (row) =>
        new UserOperationVo({
          ...row,
          id: row.requiredId,
          staffName: names.get(row.operatorStaffId) ?? '',
        }),
    );
    return { operations, total };
  }

  /**
   * 管理サイトのアカウントの名前を返します（削除したアカウントも含む）。
   *
   * @param ids - アカウントの ID
   * @returns ID ごとの名前（名前が無ければメールアドレス）
   */
  private async staffNames(ids: readonly number[]): Promise<Map<number, string>> {
    if (ids.length === 0) return new Map();
    const accounts = await this.deps.accounts.findByCondition(new StaffCondition({ ids: [...new Set(ids)] }));
    return new Map(accounts.map((account) => [account.requiredId, account.displayName]));
  }
}

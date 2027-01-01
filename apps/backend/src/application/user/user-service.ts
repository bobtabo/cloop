/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Provider, type UserStatus } from '@cloop/shared';

import { ConflictError } from '../../errors/conflict-error';
import { UnauthenticatedError } from '../../errors/unauthenticated-error';
import { UserCondition } from '../../domain/user/condition/user-condition';
import { UserProviderCondition } from '../../domain/user/condition/user-provider-condition';
import { UserSettingCondition } from '../../domain/user/condition/user-setting-condition';
import { User } from '../../domain/user/entity/user';
import { UserProvider } from '../../domain/user/entity/user-provider';
import { UserSetting } from '../../domain/user/entity/user-setting';
import type { UserProviderRepository } from '../../domain/user/repository/user-provider-repository';
import type { UserRepository } from '../../domain/user/repository/user-repository';
import type { UserSettingRepository } from '../../domain/user/repository/user-setting-repository';
import { ProviderLinkVo } from '../../domain/user/valueobject/provider-link-vo';
import type { SocialIdentity } from '../../domain/user/valueobject/social-identity';
import { UserSettingVo } from '../../domain/user/valueobject/user-setting-vo';
import type { Logger } from '../../support/logging/logger';

export type UserServiceDeps = {
  users: UserRepository;
  userProviders: UserProviderRepository;
  userSettings: UserSettingRepository;
  now: () => Date;
  logger: Logger;
};

/**
 * 退会済みのユーザーのログイン状態で呼ばれたときのエラー（401）を作ります。
 *
 * @returns 認証のエラー
 */
export const userGone = () => new UnauthenticatedError('user_not_found');

/**
 * ユーザー（アカウント・認証プロバイダーの連携・利用設定）のユースケースに共通の処理をまとめる Service クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserService {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存する部品
   */
  constructor(private readonly deps: UserServiceDeps) {}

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
   * ユーザーを取得します。
   *
   * @param userId - ユーザー ID
   * @returns ユーザー
   * @throws UnauthenticatedError ユーザーがいない（退会済み）とき
   */
  async findUser(userId: number): Promise<User> {
    const user = await this.deps.users.findById(new UserCondition({ id: userId }));
    if (user === null) throw userGone();
    return user;
  }

  /**
   * ユーザーの利用状態を返します。
   *
   * @param userId - ユーザー ID
   * @returns 利用状態。
   * ユーザーが無ければ null（退会したときは、ログイン状態も消えている）
   */
  async findStatus(userId: number): Promise<UserStatus | null> {
    const user = await this.deps.users.findById(new UserCondition({ id: userId }));
    return user?.status ?? null;
  }

  /**
   * ユーザーの行をロックします（トランザクションの中で呼びます）。
   *
   * @param userId - ユーザー ID
   * @throws UnauthenticatedError ユーザーがいないとき
   */
  async lockUser(userId: number): Promise<void> {
    if ((await this.deps.users.lockById(new UserCondition({ id: userId }))) === null) throw userGone();
  }

  /**
   * 新しいアカウント（ユーザー・連携・利用設定の初期値）を登録します。
   * トランザクションの中で呼びます。
   *
   * @param identity - ソーシャルログインの本人の情報
   * @param now - 現在の日時
   * @returns 登録したユーザーの ID
   * @throws AccountAlreadyExistsError 同じプロバイダーのアカウントがすでにあるとき
   */
  async register(identity: SocialIdentity, now: Date): Promise<number> {
    const user = await this.deps.users.create(User.create(now));
    const userId = user.requiredId;
    await this.deps.userProviders.create(UserProvider.create(userId, identity, now, { login: true }));
    await this.deps.userSettings.create(UserSetting.initial(userId, now));
    return userId;
  }

  /**
   * ユーザーを物理削除します（連携・利用設定などは ON DELETE CASCADE で消えます）。
   *
   * @param user - 削除するユーザー
   */
  deleteUser(user: User): Promise<void> {
    return this.deps.users.delete(user);
  }

  /**
   * プロバイダーのアカウントの連携を探します（プロバイダーとユーザー識別子の組で探します、メールアドレスでは探しません）。
   *
   * @param identity - ソーシャルログインの本人の情報
   * @returns 連携。
   * 無ければ null
   */
  findAccount(identity: SocialIdentity): Promise<UserProvider | null> {
    return this.deps.userProviders.findById(
      new UserProviderCondition({ provider: identity.provider, providerUserId: identity.providerUserId }),
    );
  }

  /**
   * ユーザーの連携を、連携した順に取得します。
   *
   * @param userId - ユーザー ID
   * @returns 連携の一覧
   * @throws UnauthenticatedError 1 つも無い（退会済み）とき
   */
  async findUserProviders(userId: number): Promise<UserProvider[]> {
    const links = await this.deps.userProviders.findByCondition(new UserProviderCondition({ userId }));
    if (links.length === 0) throw userGone();
    return links;
  }

  /**
   * 再ログインを記録します（連携のメールアドレス・アバター URL・最終ログイン日時を上書きします）。
   *
   * @param userProvider - 認証プロバイダーの連携
   * @param identity - ソーシャルログインの本人の情報
   * @param now - 現在の日時
   */
  async recordLogin(userProvider: UserProvider, identity: SocialIdentity, now: Date): Promise<void> {
    userProvider.recordLogin(identity, now);
    await this.deps.userProviders.update(userProvider);
  }

  /**
   * 認証したプロバイダーのアカウントの持ち主に応じて、追加できるかを決めます。
   *
   * @param userId - ユーザー ID
   * @param identity - ソーシャルログインの本人の情報
   * @returns このユーザーに紐付き済みなら already_linked、追加できるなら linkable
   * @throws ConflictError 別のユーザーに紐付いている・同じ種類のプロバイダーがあるとき
   */
  async assertLinkable(userId: number, identity: SocialIdentity): Promise<'already_linked' | 'linkable'> {
    const owner = await this.findAccount(identity);
    if (owner?.userId === userId) return 'already_linked';
    if (owner !== null) throw new ConflictError('provider_linked_to_another_user');
    const links = await this.findUserProviders(userId);
    if (links.some((l) => l.provider === identity.provider)) throw new ConflictError('provider_already_linked');
    return 'linkable';
  }

  /**
   * 連携を登録します。
   *
   * @param userId - ユーザー ID
   * @param identity - ソーシャルログインの本人の情報
   * @throws AccountAlreadyExistsError 一意の制約に違反したとき
   */
  async link(userId: number, identity: SocialIdentity): Promise<void> {
    await this.deps.userProviders.create(UserProvider.create(userId, identity, this.now(), { login: false }));
  }

  /**
   * 連携を削除します。
   *
   * @param userProvider - 削除する連携
   */
  unlink(userProvider: UserProvider): Promise<void> {
    return this.deps.userProviders.delete(userProvider);
  }

  /**
   * 連携の状態（すべての種類、連携していない種類も含める）にします。
   * ログイン中のプロバイダーは、いまのログイン状態のものです。
   * 解除済みならログイン中としません。
   *
   * @param links - ユーザーの連携
   * @param loginProvider - ログインに使った認証プロバイダー
   * @returns すべての種類の連携の状態
   */
  toLinkVos(links: UserProvider[], loginProvider: Provider): ProviderLinkVo[] {
    return Provider.codes.map((provider) => {
      const link = links.find((l) => l.provider === provider);
      return new ProviderLinkVo(
        provider,
        link !== undefined,
        link !== undefined && provider === loginProvider,
        link?.createdAt ?? null,
      );
    });
  }

  /**
   * ユーザーの利用設定を取得します。
   *
   * @param userId - ユーザー ID
   * @returns 利用設定
   * @throws UnauthenticatedError ユーザーがいないとき
   */
  async findSetting(userId: number): Promise<UserSetting> {
    const setting = await this.deps.userSettings.findById(new UserSettingCondition({ userId }));
    if (setting === null) throw userGone();
    return setting;
  }

  /**
   * 利用設定を、楽観排他ロックで保存します。
   *
   * @param setting - 保存する利用設定
   * @param version - 更新前のバージョン（楽観排他ロック）
   * @throws ConflictError version が違うとき
   */
  updateSetting(setting: UserSetting, version: number): Promise<void> {
    return this.deps.userSettings.update(setting, version);
  }

  /**
   * 利用設定の値オブジェクトにします。
   *
   * @param setting - 利用設定
   * @returns 利用設定の値オブジェクト
   */
  toSettingVo(setting: UserSetting): UserSettingVo {
    return new UserSettingVo(setting.region, setting.temperatureTendency, setting.lifestyle, setting.version);
  }
}

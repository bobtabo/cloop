import { Provider } from '@cloop/shared';

import { ConflictError, UnauthenticatedError } from '../../../domain/error';
import { UserCondition } from '../../../domain/user/condition/user-condition';
import { UserProviderCondition } from '../../../domain/user/condition/user-provider-condition';
import { UserSettingCondition } from '../../../domain/user/condition/user-setting-condition';
import { User } from '../../../domain/user/entity/user';
import { UserProvider } from '../../../domain/user/entity/user-provider';
import { UserSetting } from '../../../domain/user/entity/user-setting';
import type { UserProviderRepository } from '../../../domain/user/repository/user-provider-repository';
import type { UserRepository } from '../../../domain/user/repository/user-repository';
import type { UserSettingRepository } from '../../../domain/user/repository/user-setting-repository';
import { ProviderLinkVo } from '../../../domain/user/valueobject/provider-link-vo';
import type { SocialIdentity } from '../../../domain/user/valueobject/social-identity';
import { UserSettingVo } from '../../../domain/user/valueobject/user-setting-vo';
import type { Logger } from '../../port/logger';

export type UserServiceDeps = {
  users: UserRepository;
  userProviders: UserProviderRepository;
  userSettings: UserSettingRepository;
  now: () => Date;
  logger: Logger;
};

/** 退会済みのユーザーのログイン状態で呼ばれたら 401 にする。 */
export const userGone = () => new UnauthenticatedError('user_not_found');

/** ユーザー（アカウント・認証プロバイダーの連携・利用設定）のユースケースに共通の処理。 */
export class UserService {
  constructor(private readonly deps: UserServiceDeps) {}

  now(): Date {
    return this.deps.now();
  }

  get logger(): Logger {
    return this.deps.logger;
  }

  /** ユーザー（いなければ退会済みとして 401）。 */
  async findUser(userId: number): Promise<User> {
    const user = await this.deps.users.find(new UserCondition({ id: userId }));
    if (user === null) throw userGone();
    return user;
  }

  /** ユーザーの行をロックする（トランザクションの中で呼ぶ。ユーザーがいなければ 401）。 */
  async lockUser(userId: number): Promise<void> {
    if ((await this.deps.users.lock(new UserCondition({ id: userId }))) === null) throw userGone();
  }

  /**
   * 新しいアカウントを登録する（ユーザー・連携・利用設定の初期値）。トランザクションの中で呼ぶ。
   * 同じプロバイダーのアカウントがすでにあれば AccountAlreadyExistsError。
   */
  async register(identity: SocialIdentity, now: Date): Promise<number> {
    const user = await this.deps.users.create(User.create(now));
    const userId = user.requiredId;
    await this.deps.userProviders.create(UserProvider.create(userId, identity, now, { login: true }));
    await this.deps.userSettings.create(UserSetting.initial(userId, now));
    return userId;
  }

  /** ユーザーを物理削除する（連携・利用設定などは ON DELETE CASCADE で消える）。 */
  deleteUser(user: User): Promise<void> {
    return this.deps.users.delete(user);
  }

  /** プロバイダーのアカウントの連携（プロバイダーとユーザー識別子の組で探す。メールアドレスでは探さない）。 */
  async findAccount(identity: SocialIdentity): Promise<UserProvider | null> {
    const found = await this.deps.userProviders.findByCondition(
      new UserProviderCondition({ provider: identity.provider, providerUserId: identity.providerUserId }),
    );
    return found[0] ?? null;
  }

  /** ユーザーの連携（連携した順。1 つも無ければ退会済みとして 401）。 */
  async findUserProviders(userId: number): Promise<UserProvider[]> {
    const links = await this.deps.userProviders.findByCondition(new UserProviderCondition({ userId }));
    if (links.length === 0) throw userGone();
    return links;
  }

  /** 再ログイン：連携のメールアドレス・アバター URL・最終ログイン日時を上書きする。 */
  async recordLogin(userProvider: UserProvider, identity: SocialIdentity, now: Date): Promise<void> {
    userProvider.recordLogin(identity, now);
    await this.deps.userProviders.update(userProvider);
  }

  /**
   * 認証したプロバイダーのアカウントの持ち主に応じて、追加できるかを決める。
   * - このユーザーに紐付き済み：already_linked
   * - 別のユーザーに紐付いている・同じ種類のプロバイダーがある：409
   */
  async assertLinkable(userId: number, identity: SocialIdentity): Promise<'already_linked' | 'linkable'> {
    const owner = await this.findAccount(identity);
    if (owner?.userId === userId) return 'already_linked';
    if (owner !== null) throw new ConflictError('provider_linked_to_another_user');
    const links = await this.findUserProviders(userId);
    if (links.some((l) => l.provider === identity.provider)) throw new ConflictError('provider_already_linked');
    return 'linkable';
  }

  /** 連携を登録する（一意の制約の違反は AccountAlreadyExistsError）。 */
  async link(userId: number, identity: SocialIdentity): Promise<void> {
    await this.deps.userProviders.create(UserProvider.create(userId, identity, this.now(), { login: false }));
  }

  unlink(userProvider: UserProvider): Promise<void> {
    return this.deps.userProviders.delete(userProvider);
  }

  /**
   * 連携の状態（すべての種類。連携していない種類も含める）。
   * ログイン中のプロバイダーは、いまのログイン状態のもの。解除済みならログイン中としない。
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

  /** ユーザーの利用設定（ユーザーがいなければ 401）。 */
  async findSetting(userId: number): Promise<UserSetting> {
    const setting = await this.deps.userSettings.find(new UserSettingCondition({ userId }));
    if (setting === null) throw userGone();
    return setting;
  }

  /** 楽観排他ロックで保存する。 */
  updateSetting(setting: UserSetting, version: number): Promise<void> {
    return this.deps.userSettings.update(setting, version);
  }

  toSettingVo(setting: UserSetting): UserSettingVo {
    return new UserSettingVo(setting.region, setting.temperatureTendency, setting.lifestyle, setting.version);
  }
}

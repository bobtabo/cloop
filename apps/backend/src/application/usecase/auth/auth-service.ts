import type { Provider } from '@cloop/shared';

import { UnauthenticatedError } from '../../../domain/error';
import { User } from '../../../domain/user/entity/user';
import { UserProvider } from '../../../domain/user/entity/user-provider';
import { UserSession } from '../../../domain/user/entity/user-session';
import { UserSetting } from '../../../domain/user/entity/user-setting';
import type { UserProviderRepository } from '../../../domain/user/repository/user-provider-repository';
import type { UserRepository } from '../../../domain/user/repository/user-repository';
import type { UserSessionRepository } from '../../../domain/user/repository/user-session-repository';
import type { UserSettingRepository } from '../../../domain/user/repository/user-setting-repository';
import type { SocialIdentity } from '../../../domain/user/valueobject/social-identity';
import type { Logger } from '../../port/logger';

export type AuthServiceDeps = {
  users: UserRepository;
  userProviders: UserProviderRepository;
  userSettings: UserSettingRepository;
  userSessions: UserSessionRepository;
  now: () => Date;
  logger: Logger;
};

/** 認証（ログイン・ログイン状態・退会）のユースケースが共通で使う処理。 */
export class AuthService {
  constructor(private readonly deps: AuthServiceDeps) {}

  now(): Date {
    return this.deps.now();
  }

  get logger(): Logger {
    return this.deps.logger;
  }

  /** プロバイダーとユーザー識別子の組で、連携を探す（メールアドレスでは探さない）。 */
  findUserProvider(identity: SocialIdentity): Promise<UserProvider | null> {
    return this.deps.userProviders.findByProviderUser(identity.provider, identity.providerUserId);
  }

  /** 再ログイン：連携のメールアドレス・アバター URL・最終ログイン日時を上書きする。 */
  async recordLogin(userProvider: UserProvider, identity: SocialIdentity, now: Date): Promise<void> {
    userProvider.recordLogin(identity, now);
    await this.deps.userProviders.update(userProvider);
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

  /** ログイン状態を保存する。 */
  async startSession(userId: number, token: string, provider: Provider, now: Date): Promise<void> {
    await this.deps.userSessions.save(UserSession.create(userId, token, provider, now));
  }

  /** 有効なログイン状態（無い・期限切れは 401）。 */
  async findSession(token: string): Promise<UserSession> {
    const session = await this.deps.userSessions.findByTokenHash(UserSession.hashToken(token));
    if (session === null) throw new UnauthenticatedError('session_not_found');
    if (session.isExpired(this.now())) throw new UnauthenticatedError('session_expired');
    return session;
  }

  /** 有効期限を更新する。 */
  async updateSession(session: UserSession): Promise<void> {
    await this.deps.userSessions.update(session);
  }

  /** ログイン状態を消す（無くても成功とする）。 */
  async endSession(token: string): Promise<void> {
    await this.deps.userSessions.deleteByTokenHash(UserSession.hashToken(token));
  }

  /** ユーザーの連携（連携した順）。 */
  findUserProviders(userId: number): Promise<UserProvider[]> {
    return this.deps.userProviders.findByUserId(userId);
  }

  /** ユーザーがいなければ 401（退会済み）。 */
  async assertUserExists(userId: number): Promise<void> {
    if ((await this.deps.users.findById(userId)) === null) throw new UnauthenticatedError('user_not_found');
  }

  /** ユーザーを物理削除する（連携・利用設定・ログイン状態などは ON DELETE CASCADE で消える）。 */
  async deleteUser(userId: number): Promise<void> {
    await this.deps.users.delete(userId);
  }
}

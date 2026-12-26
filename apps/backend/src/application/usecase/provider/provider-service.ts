import { Provider } from '@cloop/shared';

import { ConflictError, UnauthenticatedError } from '../../../domain/error';
import { UserProvider } from '../../../domain/user/entity/user-provider';
import { UserSession } from '../../../domain/user/entity/user-session';
import type { UserProviderRepository } from '../../../domain/user/repository/user-provider-repository';
import type { UserRepository } from '../../../domain/user/repository/user-repository';
import type { UserSessionRepository } from '../../../domain/user/repository/user-session-repository';
import { ProviderLinkVo } from '../../../domain/user/valueobject/provider-link-vo';
import type { SocialIdentity } from '../../../domain/user/valueobject/social-identity';
import type { Logger } from '../../port/logger';

export type ProviderServiceDeps = {
  users: UserRepository;
  userProviders: UserProviderRepository;
  userSessions: UserSessionRepository;
  now: () => Date;
  logger: Logger;
};

/** 退会済みのユーザーのログイン状態で呼ばれたら 401 にする。 */
export const userGone = () => new UnauthenticatedError('user_not_found');

/** 認証プロバイダーの連携のユースケースが共通で使う処理。 */
export class ProviderService {
  constructor(private readonly deps: ProviderServiceDeps) {}

  now(): Date {
    return this.deps.now();
  }

  get logger(): Logger {
    return this.deps.logger;
  }

  /** ユーザーの連携（連携した順。1 つも無ければ退会済みとして 401）。 */
  async findUserProviders(userId: number): Promise<UserProvider[]> {
    const links = await this.deps.userProviders.findByUserId(userId);
    if (links.length === 0) throw userGone();
    return links;
  }

  /**
   * 連携の状態（すべての種類。連携していない種類も含める）。
   * ログイン中のプロバイダーは、いまのログイン状態のもの。解除済みならログイン中としない。
   */
  async toLinkVos(userId: number, token: string): Promise<ProviderLinkVo[]> {
    const [links, session] = await Promise.all([
      this.findUserProviders(userId),
      this.deps.userSessions.findByTokenHash(UserSession.hashToken(token)),
    ]);
    return Provider.codes.map((provider) => {
      const link = links.find((l) => l.provider === provider);
      return new ProviderLinkVo(
        provider,
        link !== undefined,
        link !== undefined && provider === session?.provider,
        link?.createdAt ?? null,
      );
    });
  }

  /**
   * 認証したプロバイダーのアカウントの持ち主に応じて、追加できるかを決める。
   * - このユーザーに紐付き済み：already_linked
   * - 別のユーザーに紐付いている・同じ種類のプロバイダーがある：409
   */
  async assertLinkable(userId: number, identity: SocialIdentity): Promise<'already_linked' | 'linkable'> {
    const owner = await this.deps.userProviders.findByProviderUser(identity.provider, identity.providerUserId);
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

  /** ユーザーの行をロックする（トランザクションの中で呼ぶ。ユーザーがいなければ 401）。 */
  async lockUser(userId: number): Promise<void> {
    if ((await this.deps.users.lockById(userId)) === null) throw userGone();
  }

  unlink(userProvider: UserProvider): Promise<void> {
    return this.deps.userProviders.delete(userProvider.requiredId);
  }
}

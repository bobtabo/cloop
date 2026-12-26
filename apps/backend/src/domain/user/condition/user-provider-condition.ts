import type { Provider } from '@cloop/shared';

/** 認証プロバイダーの連携（user_providers）の検索条件。指定した項目だけで絞る。 */
export class UserProviderCondition {
  constructor(
    readonly userId: number | null,
    readonly provider: Provider | null,
    /** プロバイダーのユーザー識別子（メールアドレスでは探さない）。 */
    readonly providerUserId: string | null,
  ) {}

  /** ユーザーの連携。 */
  static ofUser(userId: number): UserProviderCondition {
    return new UserProviderCondition(userId, null, null);
  }

  /** プロバイダーのアカウント（プロバイダーとユーザー識別子の組）。 */
  static ofAccount(provider: Provider, providerUserId: string): UserProviderCondition {
    return new UserProviderCondition(null, provider, providerUserId);
  }
}

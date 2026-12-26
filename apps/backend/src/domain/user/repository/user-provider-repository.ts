import type { Provider } from '@cloop/shared';

import type { UserProvider } from '../entity/user-provider';

/** 認証プロバイダーの連携（user_providers）。 */
export interface UserProviderRepository {
  /** プロバイダーとユーザー識別子の組で探す（メールアドレスでは探さない）。 */
  findByProviderUser(provider: Provider, providerUserId: string): Promise<UserProvider | null>;
  /** ユーザーの連携（連携した順）。 */
  findByUserId(userId: number): Promise<UserProvider[]>;
  /**
   * 登録して、ID の入った連携を返す。同じプロバイダーのアカウント・同じユーザーの同じ種類のプロバイダーが
   * すでにあれば AccountAlreadyExistsError。
   */
  create(userProvider: UserProvider): Promise<UserProvider>;
  update(userProvider: UserProvider): Promise<void>;
  delete(id: number): Promise<void>;
}

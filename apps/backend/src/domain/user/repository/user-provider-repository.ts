import type { UserProviderCondition } from '../condition/user-provider-condition';
import type { UserProvider } from '../entity/user-provider';

/** 認証プロバイダーの連携（user_providers）。 */
export interface UserProviderRepository {
  /** Condition の userId のユーザーの連携（連携した順）。 */
  findByUserId(condition: UserProviderCondition): Promise<UserProvider[]>;
  /** Condition の provider と providerUserId の組で探す（メールアドレスでは探さない）。 */
  findByProviderUser(condition: UserProviderCondition): Promise<UserProvider | null>;
  /**
   * 登録して、ID の入った連携を返す。同じプロバイダーのアカウント・同じユーザーの同じ種類のプロバイダーが
   * すでにあれば AccountAlreadyExistsError。
   */
  create(userProvider: UserProvider): Promise<UserProvider>;
  update(userProvider: UserProvider): Promise<void>;
  delete(userProvider: UserProvider): Promise<void>;
}

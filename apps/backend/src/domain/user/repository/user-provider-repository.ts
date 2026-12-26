import type { UserProviderCondition } from '../condition/user-provider-condition';
import type { UserProvider } from '../entity/user-provider';

/** 認証プロバイダーの連携（user_providers）。 */
export interface UserProviderRepository {
  /** 1 件を特定して取る。 */
  findById(condition: UserProviderCondition): Promise<UserProvider | null>;
  /** 条件に合う連携（連携した順）。 */
  findByCondition(condition: UserProviderCondition): Promise<UserProvider[]>;
  /**
   * 登録して、ID の入った連携を返す。同じプロバイダーのアカウント・同じユーザーの同じ種類のプロバイダーが
   * すでにあれば AccountAlreadyExistsError。
   */
  create(userProvider: UserProvider): Promise<UserProvider>;
  update(userProvider: UserProvider): Promise<void>;
  delete(userProvider: UserProvider): Promise<void>;
}

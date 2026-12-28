/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserProviderCondition } from '../condition/user-provider-condition';
import type { UserProvider } from '../entity/user-provider';

/**
 * 認証プロバイダーの連携（user_providers）の Repository インターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface UserProviderRepository {
  /**
   * 連携を 1 件取得します。
   *
   * @param condition - 検索条件
   * @returns 連携のエンティティ。
   * 無ければ null
   */
  findById(condition: UserProviderCondition): Promise<UserProvider | null>;
  /**
   * 条件に合う連携を、連携した順に検索します。
   *
   * @param condition - 検索条件
   * @returns 連携のエンティティの一覧
   */
  findByCondition(condition: UserProviderCondition): Promise<UserProvider[]>;
  /**
   * 連携を登録します。
   *
   * @param userProvider - 登録する連携
   * @returns ID の入った連携
   * @throws AccountAlreadyExistsError 同じプロバイダーのアカウント・同じユーザーの同じ種類のプロバイダーがすでにあるとき
   */
  create(userProvider: UserProvider): Promise<UserProvider>;
  /**
   * 連携を更新します。
   *
   * @param userProvider - 更新する連携
   */
  update(userProvider: UserProvider): Promise<void>;
  /**
   * 連携を削除します。
   *
   * @param userProvider - 削除する連携
   */
  delete(userProvider: UserProvider): Promise<void>;
}

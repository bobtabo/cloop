/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { userImagePrefixes } from '../../domain/image';
import type { ImageStorage } from '../../domain/image/gateway/image-storage';
import { UserCondition } from '../../domain/user/condition/user-condition';
import type { UserRepository } from '../../domain/user/repository/user-repository';
import type { UserCacheCleaner } from '../../support/cache/user-cache-cleaner';

export type AccountCleanupServiceDeps = {
  users: Pick<UserRepository, 'findById'>;
  storage: Pick<ImageStorage, 'deletePrefix'>;
  cache: UserCacheCleaner;
};

/**
 * 退会の後片付けのユースケースに共通の処理をまとめる Service クラスです（#30）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AccountCleanupService {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存する部品
   */
  constructor(private readonly deps: AccountCleanupServiceDeps) {}

  /**
   * ユーザーがまだいるか（退会の DB の削除が済んでいないか）を確かめます。
   *
   * @param userId - ユーザー ID
   * @returns ユーザーがいれば true
   */
  async userExists(userId: number): Promise<boolean> {
    return (await this.deps.users.findById(new UserCondition({ id: userId }))) !== null;
  }

  /**
   * ユーザーの画像（一時領域・保存領域、過去のバージョンも含む）を削除します。
   *
   * @param userId - ユーザー ID
   * @returns 削除した数
   */
  async deleteImages(userId: number): Promise<number> {
    let deleted = 0;
    for (const prefix of userImagePrefixes(userId)) {
      deleted += await this.deps.storage.deletePrefix(prefix);
    }
    return deleted;
  }

  /**
   * ユーザーに紐づくキャッシュのキーを削除します。
   *
   * @param userId - ユーザー ID
   * @returns 削除した数
   */
  deleteKeys(userId: number): Promise<number> {
    return this.deps.cache.deleteUserKeys(userId);
  }
}

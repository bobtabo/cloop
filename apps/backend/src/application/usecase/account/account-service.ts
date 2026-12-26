import { userImagePrefixes } from '../../../domain/image';
import type { ImageStorage } from '../../../domain/image/gateway/image-storage';
import { UserCondition } from '../../../domain/user/condition/user-condition';
import type { UserRepository } from '../../../domain/user/repository/user-repository';
import type { UserCacheCleaner } from '../../../support/cache/user-cache-cleaner';

export type AccountServiceDeps = {
  users: Pick<UserRepository, 'findById'>;
  storage: Pick<ImageStorage, 'deletePrefix'>;
  cache: UserCacheCleaner;
};

/** 退会の後片付けのユースケースに共通の処理（#30）。 */
export class AccountService {
  constructor(private readonly deps: AccountServiceDeps) {}

  /** ユーザーがまだいるか（退会の DB の削除が済んでいなければ true）。 */
  async userExists(userId: number): Promise<boolean> {
    return (await this.deps.users.findById(new UserCondition({ id: userId }))) !== null;
  }

  /** ユーザーの画像（一時領域・保存領域。過去のバージョンも含む）を消し、消した数を返す。 */
  async deleteImages(userId: number): Promise<number> {
    let deleted = 0;
    for (const prefix of userImagePrefixes(userId)) {
      deleted += await this.deps.storage.deletePrefix(prefix);
    }
    return deleted;
  }

  /** ユーザーに紐づくキャッシュのキーを消し、消した数を返す。 */
  deleteKeys(userId: number): Promise<number> {
    return this.deps.cache.deleteUserKeys(userId);
  }
}

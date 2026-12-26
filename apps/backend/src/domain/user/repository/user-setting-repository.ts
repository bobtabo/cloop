import type { UserSettingCondition } from '../condition/user-setting-condition';
import type { UserSetting } from '../entity/user-setting';

/** 利用設定（user_settings）。 */
export interface UserSettingRepository {
  /** 1 件を特定して取る。 */
  findById(condition: UserSettingCondition): Promise<UserSetting | null>;
  create(setting: UserSetting): Promise<void>;
  /** 楽観排他ロックで保存する（version の違いは ConflictError、行が無ければ NotFoundError）。 */
  update(setting: UserSetting, version: number): Promise<void>;
}

import type { UserSettingCondition } from '../condition/user-setting-condition';
import type { UserSetting } from '../entity/user-setting';

/** 利用設定（user_settings）。 */
export interface UserSettingRepository {
  /** Condition の userId で探す。 */
  findByUserId(condition: UserSettingCondition): Promise<UserSetting | null>;
  create(setting: UserSetting): Promise<void>;
  /** 楽観排他ロックで保存する（version の違いは ConflictError、行が無ければ NotFoundError）。 */
  update(setting: UserSetting, version: number): Promise<void>;
}

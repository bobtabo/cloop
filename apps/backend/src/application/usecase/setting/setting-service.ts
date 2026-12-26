import { UnauthenticatedError } from '../../../domain/error';
import type { UserSetting } from '../../../domain/user/entity/user-setting';
import type { UserSettingRepository } from '../../../domain/user/repository/user-setting-repository';
import { UserSettingVo } from '../../../domain/user/valueobject/user-setting-vo';

export type SettingServiceDeps = {
  userSettings: UserSettingRepository;
  now: () => Date;
};

/** 退会済みのユーザーのログイン状態で呼ばれたら 401 にする。 */
export const userGone = () => new UnauthenticatedError('user_not_found');

/** 利用設定のユースケースが共通で使う処理。 */
export class SettingService {
  constructor(private readonly deps: SettingServiceDeps) {}

  now(): Date {
    return this.deps.now();
  }

  /** ユーザーの利用設定（ユーザーがいなければ 401）。 */
  async findSetting(userId: number): Promise<UserSetting> {
    const setting = await this.deps.userSettings.findByUserId(userId);
    if (setting === null) throw userGone();
    return setting;
  }

  /** 楽観排他ロックで保存する。 */
  updateSetting(setting: UserSetting, version: number): Promise<void> {
    return this.deps.userSettings.update(setting, version);
  }

  toVo(setting: UserSetting): UserSettingVo {
    return new UserSettingVo(setting.region, setting.temperatureTendency, setting.lifestyle, setting.version);
  }
}

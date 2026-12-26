import type { UserSettingChange } from '../../../../domain/user/entity/user-setting';

/** 利用設定の保存の入力。 */
export class SettingUpdateDto {
  constructor(
    readonly userId: number,
    readonly change: UserSettingChange,
    readonly version: number,
  ) {}
}

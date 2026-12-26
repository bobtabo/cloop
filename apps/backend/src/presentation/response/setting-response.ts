import type { UserSettingVo } from '../../domain/user/valueobject/user-setting-vo';
import { toSnakeCase } from '../../support/mappers/case';

/** 利用設定の API の応答。 */
export class SettingResponse {
  static detail(vo: UserSettingVo) {
    return toSnakeCase(vo);
  }
}

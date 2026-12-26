import type { UserSettingVo } from '../../domain/user/valueobject/user-setting-vo';

/** 利用設定の API の応答。 */
export class SettingResponse {
  static detail(vo: UserSettingVo) {
    return {
      region: vo.region,
      temperature_tendency: vo.temperatureTendency,
      lifestyle: vo.lifestyle,
      version: vo.version,
    };
  }
}

import type { Lifestyle, Region, TemperatureTendency } from '@cloop/shared';

/** 利用設定。 */
export class UserSettingVo {
  constructor(
    readonly region: Region | null,
    readonly temperatureTendency: TemperatureTendency,
    readonly lifestyle: Lifestyle | null,
    readonly version: number,
  ) {}
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import {
  Lifestyle as LifestyleEnum,
  Region as RegionEnum,
  TemperatureTendency as TemperatureTendencyEnum,
  type CodeOf,
} from '@cloop/shared';

/** 活動地域（47 都道府県。区分値のコード。表示名は Region.label で取る） */
export const regions = RegionEnum.codes;
export type Region = CodeOf<typeof RegionEnum>;

/** 体感の傾向（表示名は TemperatureTendency.label で取る） */
export const temperatureTendencies = TemperatureTendencyEnum.codes;
export type TemperatureTendency = CodeOf<typeof TemperatureTendencyEnum>;

/** ライフスタイル（表示名は Lifestyle.label で取る） */
export const lifestyles = LifestyleEnum.codes;
export type Lifestyle = CodeOf<typeof LifestyleEnum>;

/** コーディネート提案に使う利用設定。 */
export type UserSettings = {
  region: Region;
  temperatureTendency: TemperatureTendency;
  lifestyle: Lifestyle;
};

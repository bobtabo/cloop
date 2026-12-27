/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';
import {
  Lifestyle as LifestyleEnum,
  Region as RegionEnum,
  TemperatureTendency as TemperatureTendencyEnum,
  type CodeOf,
} from '@cloop/shared';

/** 活動地域のコード。 */
export const regions = RegionEnum.codes;
export type Region = CodeOf<typeof RegionEnum>;

/** 体感の傾向のコード。 */
export const temperatureTendencies = TemperatureTendencyEnum.codes;
export type TemperatureTendency = CodeOf<typeof TemperatureTendencyEnum>;

/** ライフスタイルのコード。 */
export const lifestyles = LifestyleEnum.codes;
export type Lifestyle = CodeOf<typeof LifestyleEnum>;

/** ログイン中のユーザー（GET /auth/me）。 */
export type AuthMe = components['schemas']['AuthMe'];

/** 利用設定（GET /settings）。 */
export type Settings = components['schemas']['Settings'];

/** 利用設定のうち、画面で変えられる項目。 */
export type SettingsInput = Pick<Settings, 'region' | 'temperature_tendency' | 'lifestyle'>;

/** プロバイダーの連携状態（GET /providers の 1 件）。 */
export type ProviderLink = components['schemas']['ProviderLink'];

/** マイページに出す内容。 */
export type MyPageData = {
  me: AuthMe;
  settings: Settings;
  providers: ProviderLink[];
};

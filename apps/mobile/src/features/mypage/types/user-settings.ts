/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';

import { Lifestyle, Region, TemperatureTendency } from '@cloop/shared';

/** 活動地域のコード。 */
export const regions = Region.codes;

/** 体感の傾向のコード。 */
export const temperatureTendencies = TemperatureTendency.codes;

/** ライフスタイルのコード。 */
export const lifestyles = Lifestyle.codes;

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

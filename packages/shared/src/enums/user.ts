/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type CodeOf, defineEnum } from './define';

/** 体感の傾向。 */
export const TemperatureTendency = defineEnum([
  { code: 'heat_sensitive', label: '暑がり' },
  { code: 'normal', label: '普通' },
  { code: 'cold_sensitive', label: '寒がり' },
]);
export type TemperatureTendency = CodeOf<typeof TemperatureTendency>;

/** ライフスタイル。 */
export const Lifestyle = defineEnum([
  { code: 'desk_work', label: 'デスクワーク中心' },
  { code: 'active', label: '外出が多い' },
  { code: 'home', label: '在宅中心' },
]);
export type Lifestyle = CodeOf<typeof Lifestyle>;

/** 認証プロバイダー。 */
export const Provider = defineEnum([
  { code: 'google', label: 'Google' },
  { code: 'line', label: 'LINE' },
  { code: 'amazon', label: 'Amazon' },
]);
export type Provider = CodeOf<typeof Provider>;

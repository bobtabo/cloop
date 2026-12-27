/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type CodeOf, defineEnum } from './define';

/** 着用シーン（TPO）。 */
export const Scene = defineEnum([
  { code: 'work', label: '通勤・仕事' },
  { code: 'holiday', label: '休日' },
  { code: 'outing', label: '外出' },
]);
export type Scene = CodeOf<typeof Scene>;

/** 体感評価。 */
export const Feeling = defineEnum([
  { code: 'hot', label: '暑かった' },
  { code: 'slightly_hot', label: '少し暑かった' },
  { code: 'comfortable', label: 'ちょうど良かった' },
  { code: 'slightly_cold', label: '少し寒かった' },
  { code: 'cold', label: '寒かった' },
]);
export type Feeling = CodeOf<typeof Feeling>;

/** 天候。 */
export const WeatherCondition = defineEnum([
  { code: 'sunny', label: '晴れ' },
  { code: 'cloudy', label: 'くもり' },
  { code: 'rainy', label: '雨' },
  { code: 'snowy', label: '雪' },
]);
export type WeatherCondition = CodeOf<typeof WeatherCondition>;

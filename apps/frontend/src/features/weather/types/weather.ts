/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';

/** 天気予報。 */
export type WeatherForecast = components['schemas']['WeatherForecast'];

/** 活動地域。 */
export type RegionCode = WeatherForecast['region'];

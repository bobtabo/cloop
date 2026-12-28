/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { WeatherForecastVo } from '../../domain/weather/valueobject/weather-forecast-vo';
import type { WeatherForecastDetailDto } from './dto/weather-forecast-detail-dto';
import type { WeatherService } from './weather-service';

/**
 * 天気予報の画面の予報（ホーム・提案条件、#35）を返す UseCase クラスです。
 * 活動地域は、指定がなければ利用設定の活動地域を使います（どちらもなければ region_not_set）。
 * 日付は、指定がなければ今日です。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WeatherForecastDetail {
  /**
   * コンストラクタです。
   *
   * @param service - 気象の Service
   */
  constructor(private readonly service: WeatherService) {}

  /**
   * 天気予報を返します。
   *
   * @param dto - 入力の DTO
   * @returns 天気予報
   * @throws BusinessRuleError 活動地域が無い（region_not_set）・日付が今日・明日でない（date_out_of_range）とき
   * @throws ExternalServiceError 気象を取得できないとき
   */
  async execute(dto: WeatherForecastDetailDto): Promise<WeatherForecastVo> {
    const region = dto.region ?? (await this.service.settingRegion(dto.userId));
    return this.service.forecast(region, dto.date ?? this.service.today());
  }
}

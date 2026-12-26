import type { WeatherForecastVo } from '../../../domain/weather/valueobject/weather-forecast-vo';
import type { WeatherForecastDetailDto } from './dto/weather-forecast-detail-dto';
import type { WeatherService } from './weather-service';

/**
 * 天気予報の画面の予報（ホーム・提案条件。#35）。
 * 活動地域は、指定がなければ利用設定の活動地域（どちらもなければ region_not_set）。日付は、指定がなければ今日。
 */
export class WeatherForecastDetail {
  constructor(private readonly service: WeatherService) {}

  async execute(dto: WeatherForecastDetailDto): Promise<WeatherForecastVo> {
    const region = dto.region ?? (await this.service.settingRegion(dto.userId));
    return this.service.forecast(region, dto.date ?? this.service.today());
  }
}

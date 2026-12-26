import type { UserSettingVo } from '../../../domain/user/valueobject/user-setting-vo';
import type { SettingDetailDto } from './dto/setting-detail-dto';
import type { SettingService } from './setting-service';

/** 利用設定の取得。 */
export class SettingDetail {
  constructor(private readonly service: SettingService) {}

  async execute(dto: SettingDetailDto): Promise<UserSettingVo> {
    return this.service.toVo(await this.service.findSetting(dto.userId));
  }
}

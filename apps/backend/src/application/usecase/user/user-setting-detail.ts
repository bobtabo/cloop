import type { UserSettingVo } from '../../../domain/user/valueobject/user-setting-vo';
import type { UserSettingDetailDto } from './dto/user-setting-detail-dto';
import type { UserService } from './user-service';

/** 利用設定の取得。 */
export class UserSettingDetail {
  constructor(private readonly service: UserService) {}

  async execute(dto: UserSettingDetailDto): Promise<UserSettingVo> {
    return this.service.toSettingVo(await this.service.findSetting(dto.userId));
  }
}

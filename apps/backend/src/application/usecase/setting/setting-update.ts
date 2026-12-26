import { NotFoundError } from '../../../domain/error';
import type { SettingUpdateDto } from './dto/setting-update-dto';
import { type SettingService, userGone } from './setting-service';

/** 利用設定の保存（楽観排他ロック。version の違いは 409）。 */
export class SettingUpdate {
  constructor(private readonly service: SettingService) {}

  async execute(dto: SettingUpdateDto): Promise<void> {
    const setting = await this.service.findSetting(dto.userId);
    setting.change(dto.change, this.service.now());
    try {
      await this.service.updateSetting(setting, dto.version);
    } catch (error) {
      // 読んだ後に退会した
      if (error instanceof NotFoundError) throw userGone();
      throw error;
    }
  }
}

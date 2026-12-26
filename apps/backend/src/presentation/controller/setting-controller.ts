import type { Context } from 'hono';

import { SettingDetailDto } from '../../application/usecase/setting/dto/setting-detail-dto';
import { SettingUpdateDto } from '../../application/usecase/setting/dto/setting-update-dto';
import { SettingDetail } from '../../application/usecase/setting/setting-detail';
import { SettingService, type SettingServiceDeps } from '../../application/usecase/setting/setting-service';
import { SettingUpdate } from '../../application/usecase/setting/setting-update';
import type { AppEnv, BodyOf } from '../http/env';
import { requireUserId } from '../middleware/authenticate';
import { SettingResponse } from '../response/setting-response';

export type SettingControllerDeps = SettingServiceDeps;

/** 利用設定の API。 */
export class SettingController {
  private readonly service: SettingService;

  constructor(deps: SettingControllerDeps) {
    this.service = new SettingService(deps);
  }

  async detail(c: Context<AppEnv>) {
    const vo = await new SettingDetail(this.service).execute(new SettingDetailDto(requireUserId(c)));
    return c.json(SettingResponse.detail(vo));
  }

  async update(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'updateSettings'>;
    const change = {
      region: body.region,
      temperatureTendency: body.temperature_tendency,
      lifestyle: body.lifestyle ?? null,
    };
    await new SettingUpdate(this.service).execute(new SettingUpdateDto(requireUserId(c), change, body.version));
    return c.json({ message: 'SUCCESS' });
  }
}

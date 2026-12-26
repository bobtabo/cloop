import type { Context } from 'hono';

import { UserSettingDetailDto } from '../../application/usecase/user/dto/user-setting-detail-dto';
import { UserSettingUpdateDto } from '../../application/usecase/user/dto/user-setting-update-dto';
import { UserService, type UserServiceDeps } from '../../application/usecase/user/user-service';
import { UserSettingDetail } from '../../application/usecase/user/user-setting-detail';
import { UserSettingUpdate } from '../../application/usecase/user/user-setting-update';
import type { AppEnv, BodyOf } from '../http/env';
import { requireUserId } from '../middleware/authenticate';
import { SettingResponse } from '../response/setting-response';

export type SettingControllerDeps = Omit<UserServiceDeps, 'logger'>;

/** 利用設定の API。 */
export class SettingController {
  constructor(private readonly deps: SettingControllerDeps) {}

  /** リクエストのロガーを使う Service。 */
  private service(c: Context<AppEnv>): UserService {
    return new UserService({ ...this.deps, logger: c.get('logger') });
  }

  async detail(c: Context<AppEnv>) {
    const vo = await new UserSettingDetail(this.service(c)).execute(new UserSettingDetailDto(requireUserId(c)));
    return c.json(SettingResponse.detail(vo));
  }

  async update(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'updateSettings'>;
    const change = {
      region: body.region,
      temperatureTendency: body.temperature_tendency,
      lifestyle: body.lifestyle ?? null,
    };
    await new UserSettingUpdate(this.service(c)).execute(
      new UserSettingUpdateDto(requireUserId(c), change, body.version),
    );
    return c.json({ message: 'SUCCESS' });
  }
}

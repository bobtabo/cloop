import { Hono } from 'hono';

import { SettingController, type SettingControllerDeps } from '../controller/setting-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/** 利用設定のルート（URL・ミドルウェアと SettingController の対応付け）。 */
export function settingRoute(deps: SettingControllerDeps & { authenticate: Authenticator }) {
  const controller = new SettingController(deps);

  return new Hono<AppEnv>()
    .get('/settings', deps.authenticate, (c) => controller.detail(c))
    .put('/settings/update', deps.authenticate, validate('updateSettings'), (c) => controller.update(c));
}

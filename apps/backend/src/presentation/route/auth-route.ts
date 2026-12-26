import { Hono } from 'hono';

import { AuthController, type AuthControllerDeps } from '../controller/auth-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/** 認証のルート（URL・ミドルウェアと AuthController の対応付け）。 */
export function authRoute(deps: AuthControllerDeps & { authenticate: Authenticator }) {
  const controller = new AuthController(deps);

  return new Hono<AppEnv>()
    .post('/auth/login', validate('login'), (c) => controller.login(c))
    .post('/auth/logout', deps.authenticate, (c) => controller.logout(c))
    .get('/auth/me', deps.authenticate, (c) => controller.me(c))
    .delete('/auth/me/delete', deps.authenticate, validate('deleteMe'), (c) => controller.delete(c));
}

import type { Context, MiddlewareHandler } from 'hono';
import { createMiddleware } from 'hono/factory';

import { UnauthenticatedError } from '../../domain/error';
import type { AppEnv } from '../http/env';

/**
 * 認証のミドルウェア（#29）。アクセストークンを確かめ、ログイン中のユーザー ID を設定する（setUserId）。
 * JWT の検証は #130 で作る。認証が要るルートは、これを付けてから requireUserId でユーザー ID を取る。
 */
export type Authenticator = MiddlewareHandler<AppEnv>;

/** 認証をまだ組み込んでいない間の認証（すべて 401）。#130 で JWT の検証に置き換える。 */
export const rejectAllAuthenticator: Authenticator = createMiddleware<AppEnv>(() => {
  throw new UnauthenticatedError('authenticator_not_configured');
});

/** ログイン中のユーザー ID。認証のミドルウェアを通っていなければ 401。 */
export function requireUserId(c: Context<AppEnv>): number {
  const userId = c.get('userId');
  if (userId === undefined) {
    throw new UnauthenticatedError('missing_user');
  }
  return userId;
}

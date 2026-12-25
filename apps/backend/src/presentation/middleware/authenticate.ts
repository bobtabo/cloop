import type { Context, MiddlewareHandler } from 'hono';
import { createMiddleware } from 'hono/factory';

import type { AccessTokenVerifier } from '../../application/port/auth';
import { UnauthenticatedError } from '../../domain/error';
import type { AppEnv } from '../http/env';
import { setUserId } from './request-context';

/**
 * 認証のミドルウェア（#29）。アクセストークンを確かめ、ログイン中のユーザー ID を設定する（setUserId）。
 * 認証が要るルートは、これを付けてから requireUserId でユーザー ID を取る。
 */
export type Authenticator = MiddlewareHandler<AppEnv>;

/** 認可サーバーの設定が無い間の認証（すべて 401。ローカルで認可サーバーを動かしていないとき）。 */
export const rejectAllAuthenticator: Authenticator = createMiddleware<AppEnv>(() => {
  throw new UnauthenticatedError('authenticator_not_configured');
});

/** `Authorization: Bearer <JWT>` の JWT（無い・形が違えば null）。 */
export function bearerToken(header: string | undefined): string | null {
  const match = /^Bearer[ ]+([^\s]+)\s*$/i.exec(header ?? '');
  return match?.[1] ?? null;
}

/**
 * JWT の認証（#26・#29）。`Authorization: Bearer` の JWT を認可サーバーで検証し、会員 ID をログイン中のユーザー ID にする。
 * - JWT が無い・無効・期限切れは 401（クライアントはリフレッシュを 1 回試す）
 * - 認可サーバーに接続できないときは 503（検証を省いて処理を続けない）
 */
export function jwtAuthenticator(verifier: AccessTokenVerifier): Authenticator {
  return createMiddleware<AppEnv>(async (c, next) => {
    const token = bearerToken(c.req.header('Authorization'));
    if (!token) throw new UnauthenticatedError('missing_access_token');
    const { userId } = await verifier.verify(token);
    setUserId(c, userId);
    await next();
  });
}

/** ログイン中のユーザー ID。認証のミドルウェアを通っていなければ 401。 */
export function requireUserId(c: Context<AppEnv>): number {
  const userId = c.get('userId');
  if (userId === undefined) {
    throw new UnauthenticatedError('missing_user');
  }
  return userId;
}

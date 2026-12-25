import { createMiddleware } from 'hono/factory';

import type { Logger } from '../../application/port/logger';
import { runWithLogContext, setLogContext } from '../../infrastructure/logging/logger';
import type { AppEnv } from '../http/env';

/** リクエスト ID を返すレスポンスのヘッダー（#31・#49）。 */
export const REQUEST_ID_HEADER = 'X-Request-Id';

/**
 * リクエスト ID・ロガーを用意し、レスポンスのヘッダーでリクエスト ID を返す（#49）。
 * リクエスト ID は API Gateway のリクエスト ID を使う。Lambda を介さないとき（ローカルの Node.js・テスト）は作る。
 * クライアントが送ったリクエスト ID は使わない（ログを偽れないようにするため）。
 */
export const requestContext = (logger: Logger, createId: () => string = () => crypto.randomUUID()) =>
  createMiddleware<AppEnv>(async (c, next) => {
    const requestId = c.env?.requestContext?.requestId || createId();
    c.set('requestId', requestId);
    c.set('logger', logger);
    await runWithLogContext({ requestId }, async () => {
      await next();
    });
    c.header(REQUEST_ID_HEADER, requestId);
  });

/**
 * ログイン中のユーザー ID を設定する（認証のミドルウェアが JWT の検証の後に呼ぶ。#130）。
 * ハンドラーの c.get('userId') と、以降のログの user_id の両方に入る。
 */
export function setUserId(c: { set: (key: 'userId', value: number) => void }, userId: number): void {
  c.set('userId', userId);
  setLogContext({ userId });
}

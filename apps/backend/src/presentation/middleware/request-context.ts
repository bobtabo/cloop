/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createMiddleware } from 'hono/factory';

import type { Logger } from '../../support/logging/logger';
import { runWithLogContext, setLogContext } from '../../infrastructure/logging/logger';
import type { AppEnv } from '../http/env';

/** リクエスト ID を返すレスポンスのヘッダー（#31・#49）。 */
export const REQUEST_ID_HEADER = 'X-Request-Id';

/**
 * リクエスト ID・ロガーを用意し、レスポンスのヘッダーでリクエスト ID を返すミドルウェアを作ります（#49）。
 *
 * リクエスト ID は API Gateway のリクエスト ID を使います。Lambda を介さないとき（ローカルの Node.js・テスト）は作ります。
 * クライアントが送ったリクエスト ID は使いません（ログを偽れないようにするためです）。
 *
 * @param logger - ロガー
 * @param createId - リクエスト ID を作る関数
 * @returns ミドルウェア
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
 * ログイン中のユーザー ID を設定します（認証のミドルウェアが呼びます。#130）。
 *
 * ハンドラーの c.get('userId') と、以降のログの user_id の両方に入ります。
 *
 * @param c - リクエストのコンテキスト
 * @param userId - ユーザー ID
 */
export function setUserId(c: { set: (key: 'userId', value: number) => void }, userId: number): void {
  c.set('userId', userId);
  setLogContext({ userId });
}

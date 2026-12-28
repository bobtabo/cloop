/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { routePath } from 'hono/route';
import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';

import type { IdempotencyStore } from '../../support/cache/idempotency-store';
import { ConflictError } from '../../errors/conflict-error';
import { userKey } from '../../support/cache/keys';
import { serializeError } from '../../support/logging/serialize-error';
import type { AppEnv } from '../http/env';

export const IDEMPOTENCY_KEY_HEADER = 'Idempotency-Key';
/** 保持した結果を返したことを示すレスポンスのヘッダー。 */
export const IDEMPOTENT_REPLAYED_HEADER = 'Idempotent-Replayed';

export type IdempotencyOptions = {
  /** 結果を保持する期間（秒）。 */
  ttlSeconds: number;
  /**
   * 処理中として扱う期間（秒）。
   * 処理が止まっても、この後は同じキーで再試行できる。
   */
  lockSeconds: number;
  /**
   * 保持した結果（JSON）を返す前に作り直す（任意）。
   * 有効期限のある値（画像の署名付き URL など）を含む応答は、
   * 保持した期間の途中で期限が切れるため、ここで最新の値にする。
   */
  refreshReplay?: (body: unknown, c: Context<AppEnv>) => Promise<unknown>;
};

export const DEFAULT_IDEMPOTENCY: IdempotencyOptions = { ttlSeconds: 24 * 60 * 60, lockSeconds: 60 };

/**
 * 冪等キー（#33「二重送信の防止」）のミドルウェアを作ります。
 * 二重に作られると困る作成の API（アイテム・着用履歴の登録）に付けます。
 * validate（Idempotency-Key ヘッダーの形式）と認証のミドルウェアの後に置きます。
 * - ユーザー ID・API・冪等キーの組で、成功（2xx）した結果を保持し、同じキーのリクエストには保持した結果を返します
 * - 処理中の同じキーは 409（duplicated_request）にします
 * - 失敗（4xx・5xx・例外）したら、キーを消して同じキーで再試行できるようにします
 * - 保持先（Valkey）が使えないときは、冪等キーを確かめずに処理します（#33）
 *
 * @param store - 冪等キーの保持先
 * @param options - 保持期間・再送の応答の作り直し
 * @returns ミドルウェア
 */
export const idempotency = (store: IdempotencyStore, options: IdempotencyOptions = DEFAULT_IDEMPOTENCY) =>
  createMiddleware<AppEnv>(async (c, next) => {
    const userId = c.get('userId');
    const idempotencyKey = c.req.header(IDEMPOTENCY_KEY_HEADER)?.trim();
    if (userId === undefined) {
      throw new Error('idempotency は認証のミドルウェアの後に置いてください');
    }
    if (!idempotencyKey) {
      throw new Error('idempotency は Idempotency-Key を必須にする validate の後に置いてください');
    }
    const logger = c.get('logger');
    const key = userKey('idempotency', userId, c.req.method, routePath(c, -1), idempotencyKey);

    let begun: Awaited<ReturnType<IdempotencyStore['begin']>> | null = null;
    try {
      begun = await store.begin(key, options.lockSeconds);
    } catch (error) {
      logger.warn('idempotency_unavailable', { error: serializeError(error) });
    }

    if (begun?.state === 'processing') {
      throw new ConflictError('duplicated_request');
    }
    if (begun?.state === 'completed') {
      const { status, contentType, body: stored } = begun.response;
      logger.info('idempotent_replayed', { status });
      const body = options.refreshReplay
        ? JSON.stringify(await options.refreshReplay(JSON.parse(stored) as unknown, c))
        : stored;
      return new Response(body, {
        status,
        headers: { ...(contentType ? { 'Content-Type': contentType } : {}), [IDEMPOTENT_REPLAYED_HEADER]: 'true' },
      });
    }

    await next();
    if (!begun) {
      return;
    }

    try {
      if (!c.error && c.res.status >= 200 && c.res.status < 300) {
        const response = c.res.clone();
        await store.complete(
          key,
          { status: response.status, contentType: response.headers.get('Content-Type'), body: await response.text() },
          options.ttlSeconds,
        );
      } else {
        await store.release(key);
      }
    } catch (error) {
      logger.warn('idempotency_unavailable', { error: serializeError(error) });
    }
  });

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { ExternalServiceError } from '../../../../src/errors/external-service-error';
import { captureLogger, fakeAuth, testApp } from '../../../helpers/test-helpers';
import { connectTestValkey } from '../../../integration/integration-helpers';
import { validate } from '../../../../src/presentation/middleware/validate';
import { idempotency } from '../../../../src/presentation/middleware/idempotency';
import { LoginSession } from '../../../../src/presentation/http/login-session';
import { LOGIN_SESSION_TTL_SECONDS, LoginSessionStore } from '../../../../src/presentation/http/login-session-store';
import { userKey } from '../../../../src/support/cache/keys';
import { createValkeyClient } from '../../../../src/infrastructure/storage/valkey/valkey-client';
import { optionalCache } from '../../../../src/support/cache/optional-cache';
import { ValkeyCache } from '../../../../src/infrastructure/storage/valkey/valkey-cache';
import { ValkeyIdempotencyStore } from '../../../../src/infrastructure/storage/valkey/valkey-idempotency-store';
import { ValkeyRateLimitStore } from '../../../../src/infrastructure/storage/valkey/valkey-rate-limit-store';

const client = connectTestValkey();
const cache = new ValkeyCache(client);

afterAll(() => client.quit());
beforeEach(async () => {
  await client.flushdb();
});

describe('ValkeyCache', () => {
  it('JSON で保持し、保持期間を必ず設ける', async () => {
    await cache.set('job:abc', { status: 'processing', count: 1 }, 60);
    expect(await cache.get('job:abc')).toEqual({ status: 'processing', count: 1 });
    const ttl = await client.ttl('job:abc');
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(60);
    await cache.delete('job:abc');
    expect(await cache.get('job:abc')).toBeNull();
  });

  it('replace は、キーが残っているときだけ置き換える（消したキーを作り直さない）', async () => {
    expect(await cache.replace('session:1:x', { a: 1 }, 60)).toBe(false);
    expect(await client.exists('session:1:x')).toBe(0);
    await cache.set('session:1:x', { a: 1 }, 10);
    expect(await cache.replace('session:1:x', { a: 2 }, 60)).toBe(true);
    expect(await cache.get('session:1:x')).toEqual({ a: 2 });
    expect(await client.ttl('session:1:x')).toBeGreaterThan(10);
  });

  it('compareAndReplace は、いまの値が読んだときの値と同じときだけ置き換える', async () => {
    expect(await cache.compareAndReplace('suggestion:1:set', { a: 1 }, { a: 2 }, 60)).toBe(false);
    expect(await client.exists('suggestion:1:set')).toBe(0);
    await cache.set('suggestion:1:set', { a: 1, b: [1.5, null] }, 10);
    const read = await cache.get('suggestion:1:set');
    await cache.set('suggestion:1:set', { a: 9, b: [] }, 10);
    expect(await cache.compareAndReplace('suggestion:1:set', read, { a: 2 }, 60)).toBe(false);
    expect(await cache.get('suggestion:1:set')).toEqual({ a: 9, b: [] });
    const latest = await cache.get('suggestion:1:set');
    expect(await cache.compareAndReplace('suggestion:1:set', latest, { a: 2 }, 60)).toBe(true);
    expect(await cache.get('suggestion:1:set')).toEqual({ a: 2 });
    expect(await client.ttl('suggestion:1:set')).toBeGreaterThan(10);
  });

  it('保持期間のないキーは作らない', async () => {
    await expect(cache.set('k', 1, 0)).rejects.toThrow('保持期間');
    expect(await client.exists('k')).toBe(0);
  });

  it('退会時に、そのユーザーのキーだけを消す', async () => {
    await cache.set(userKey('idempotency', 1, 'POST', '/api/items/store', 'a'), {}, 60);
    await cache.set(userKey('rate-limit', 1, 'suggestion'), 1, 60);
    await cache.set(userKey('idempotency', 11, 'POST', '/api/items/store', 'a'), {}, 60);
    await cache.set(userKey('rate-limit', 21, 'x:1:y'), 1, 60);
    expect(await cache.deleteUserKeys(1)).toBe(2);
    expect((await client.keys('*')).sort()).toEqual(['idempotency:11:POST:/api/items/store:a', 'rate-limit:21:x:1:y']);
  });
});

describe('ログイン状態（LoginSessionStore）', () => {
  it('ユーザー ID と JWT の組で保存・確認・削除し、退会の後片付けでも消える', async () => {
    const sessions = new LoginSessionStore(cache, () => new Date());
    await sessions.start(new LoginSession(1, 'jwt-1', 'google'));
    await sessions.start(new LoginSession(1, 'jwt-other-device', 'line'));
    const [key] = await client.keys('session:1:*');
    expect(key).toMatch(/^session:1:[0-9a-f]{64}$/);
    expect(await client.ttl(key!)).toBeGreaterThan(LOGIN_SESSION_TTL_SECONDS - 10);
    expect(await client.get(key!)).not.toContain('jwt-1');

    expect((await sessions.find(1, 'jwt-1')).session).toMatchObject({ userId: 1, provider: 'google' });
    await expect(sessions.find(2, 'jwt-1')).rejects.toMatchObject({ reason: 'session_not_found' });

    await sessions.end(new LoginSession(1, 'jwt-1', 'google'));
    await expect(sessions.find(1, 'jwt-1')).rejects.toMatchObject({ reason: 'session_not_found' });
    await sessions.endAll(1);
    await expect(sessions.find(1, 'jwt-other-device')).rejects.toMatchObject({ reason: 'session_not_found' });
  });
});

describe('ValkeyRateLimitStore', () => {
  it('回数を数え、保持期間は最初の 1 回だけ設ける（枠を延ばさない）', async () => {
    const store = new ValkeyRateLimitStore(client);
    expect(await store.hit('rate-limit:1:x', 60)).toBe(1);
    await client.expire('rate-limit:1:x', 30);
    expect(await store.hit('rate-limit:1:x', 60)).toBe(2);
    expect(await client.ttl('rate-limit:1:x')).toBeLessThanOrEqual(30);
  });
});

describe('ValkeyIdempotencyStore', () => {
  it('処理中 → 結果の保持 → 解放', async () => {
    const store = new ValkeyIdempotencyStore(client);
    expect(await store.begin('idempotency:1:k', 60)).toEqual({ state: 'started' });
    expect(await store.begin('idempotency:1:k', 60)).toEqual({ state: 'processing' });
    const response = { status: 200, contentType: 'application/json', body: '{"id":1}' };
    await store.complete('idempotency:1:k', response, 3600);
    expect(await store.begin('idempotency:1:k', 60)).toEqual({ state: 'completed', response });
    expect(await client.ttl('idempotency:1:k')).toBeGreaterThan(60);
    await store.release('idempotency:1:k');
    expect(await store.begin('idempotency:1:k', 60)).toEqual({ state: 'started' });
  });

  it('API で同じ冪等キーに、最初の結果を返す', async () => {
    const store = new ValkeyIdempotencyStore(client);
    const { app } = testApp({ rateLimitStore: new ValkeyRateLimitStore(client), idempotencyStore: store });
    let calls = 0;
    app.post('/wear-records/store', fakeAuth, validate('createWearRecord'), idempotency(store), (c) => {
      calls += 1;
      return c.json({ id: calls });
    });
    const send = () =>
      app.request('/api/wear-records/store', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'key-1' },
        body: JSON.stringify({ worn_on: '2026-12-24', region: 'tokyo', item_ids: [1] }),
      });
    expect(await (await send()).json()).toEqual({ id: 1 });
    const replayed = await send();
    expect(replayed.headers.get('Idempotent-Replayed')).toBe('true');
    expect(await replayed.json()).toEqual({ id: 1 });
    expect(calls).toBe(1);
  });
});

describe('Valkey が使えないとき', () => {
  const down = createValkeyClient({ host: '127.0.0.1', port: 1, db: 0 }, { retryStrategy: () => null });
  afterAll(() => down.disconnect());

  it('すぐに ExternalServiceError（503）にする', async () => {
    const started = Date.now();
    const error = await new ValkeyCache(down).get('k').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ExternalServiceError);
    expect((error as ExternalServiceError).service).toBe('valkey');
    expect(Date.now() - started).toBeLessThan(3000);
  });

  it('optionalCache は、キャッシュなしで続ける（読み込みは null、書き込みは何もしない）', async () => {
    const { logger, lines } = captureLogger();
    const optional = optionalCache(new ValkeyCache(down), logger);
    expect(await optional.get('k')).toBeNull();
    await expect(optional.set('k', 1, 60)).resolves.toBeUndefined();
    await expect(optional.delete('k')).resolves.toBeUndefined();
    expect(lines.filter((line) => line.message === 'cache_unavailable')).toHaveLength(3);
  });
});

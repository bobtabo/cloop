import { describe, expect, it, vi } from 'vitest';

import type { IdempotencyStore } from '../../application/port/idempotency-store';
import type { RateLimitStore } from '../../application/port/rate-limit-store';
import { fakeAuth, testApp } from '../../test/helpers';
import { idempotency } from './idempotency';
import { rateLimit } from './rate-limit';
import { validate } from './validate';

const json = (body: unknown, headers: Record<string, string> = {}) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify(body),
});

describe('validate', () => {
  // 実際のルート（/items）と重ならないパスに、検証だけのルートを置く
  it('クエリを型に直して確かめ、整えた値を input に置く', async () => {
    const { app } = testApp();
    app.get('/validate-test/items', validate('listItems'), (c) => c.json(c.get('input').query));
    const res = await app.request(
      '/api/validate-test/items?limit=20&categories=tops&categories=outer&keyword=%20%E3%83%8B%E3%83%83%E3%83%88%20',
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ limit: 20, categories: ['tops', 'outer'], keyword: 'ニット' });
  });

  it('違反はまとめて 400（validation_error）で返す', async () => {
    const { app } = testApp();
    app.put('/settings/update', validate('updateSettings'), (c) => c.json({ message: 'SUCCESS' }));
    const res = await app.request('/api/settings/update', {
      ...json({ region: 'atlantis', temperature_tendency: 'normal' }),
      method: 'PUT',
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      message: 'validation_error',
      errors: expect.arrayContaining([
        { field: 'region', code: 'invalid_value' },
        { field: 'lifestyle', code: 'required' },
        { field: 'version', code: 'required' },
      ]),
    });
  });

  it('JSON として読めない本文・JSON でない Content-Type は 400（bad_request）', async () => {
    const { app } = testApp();
    app.put('/settings/update', validate('updateSettings'), (c) => c.json({ message: 'SUCCESS' }));
    const broken = await app.request('/api/settings/update', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: '{"region":',
    });
    expect(broken.status).toBe(400);
    expect(await broken.json()).toEqual({ message: 'bad_request' });
    const text = await app.request('/api/settings/update', {
      method: 'PUT',
      headers: { 'Content-Type': 'text/plain' },
      body: '{}',
    });
    expect(await text.json()).toEqual({ message: 'bad_request' });
  });

  it('必須の本文が無ければ 400（validation_error）', async () => {
    const { app } = testApp();
    app.put('/settings/update', validate('updateSettings'), (c) => c.json({ message: 'SUCCESS' }));
    const res = await app.request('/api/settings/update', { method: 'PUT' });
    expect(await res.json()).toEqual({ message: 'validation_error', errors: [{ field: '', code: 'required' }] });
  });

  it('パスのパラメーターを確かめる', async () => {
    const { app } = testApp();
    app.get('/validate-test/items/:id', validate('getItem'), (c) => c.json(c.get('input').path));
    expect(await (await app.request('/api/validate-test/items/12')).json()).toEqual({ id: 12 });
    const res = await app.request('/api/validate-test/items/abc');
    expect(await res.json()).toEqual({
      message: 'validation_error',
      errors: [{ field: 'id', code: 'invalid_format' }],
    });
  });
});

describe('CORS', () => {
  it('Web アプリのオリジンだけを受け付ける', async () => {
    const { app } = testApp();
    const allowed = await app.request('/api/health', { headers: { Origin: 'https://web.example.test' } });
    expect(allowed.headers.get('Access-Control-Allow-Origin')).toBe('https://web.example.test');
    expect(allowed.headers.get('Access-Control-Allow-Credentials')).toBeNull();
    expect(allowed.headers.get('Access-Control-Expose-Headers')).toContain('X-Request-Id');
    const denied = await app.request('/api/health', { headers: { Origin: 'https://evil.example.test' } });
    expect(denied.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });

  it('プリフライトに答え、クッキーの送信はクッキーを扱う API だけに許可する', async () => {
    const { app } = testApp();
    const preflight = (path: string) =>
      app.request(path, {
        method: 'OPTIONS',
        headers: {
          Origin: 'https://web.example.test',
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'content-type,x-requested-with',
        },
      });
    const refresh = await preflight('/api/auth/refresh');
    expect(refresh.status).toBe(204);
    expect(refresh.headers.get('Access-Control-Allow-Credentials')).toBe('true');
    expect(refresh.headers.get('Access-Control-Allow-Headers')).toContain('X-Requested-With');
    expect((await preflight('/api/auth/login')).headers.get('Access-Control-Allow-Credentials')).toBe('true');
    expect((await preflight('/api/auth/logout')).headers.get('Access-Control-Allow-Credentials')).toBe('true');
    // クライアントがクッキーを送らないため、ほかの API（JWT の Authorization 付き）は資格情報なしで通る
    const me = await app.request('/api/auth/me', {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://web.example.test',
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'authorization',
      },
    });
    expect(me.headers.get('Access-Control-Allow-Origin')).toBe('https://web.example.test');
    expect(me.headers.get('Access-Control-Allow-Headers')).toContain('Authorization');
    const items = await preflight('/api/items/store');
    expect(items.headers.get('Access-Control-Allow-Credentials')).toBeNull();
    expect(items.headers.get('Access-Control-Allow-Headers')).toContain('Idempotency-Key');
  });
});

describe('rateLimit', () => {
  it('枠の回数を超えたら 429（too_many_requests）にし、ユーザーごとに数える', async () => {
    const { app, store } = testApp();
    app.post(
      '/suggestions/store',
      fakeAuth,
      rateLimit(store, { name: 'suggestion', limit: 2, windowSeconds: 60 }),
      (c) => c.json({ ok: true }, 202),
    );
    const send = (user: string) =>
      app.request('/api/suggestions/store', { method: 'POST', headers: { 'X-Test-User': user } });
    expect((await send('1')).status).toBe(202);
    expect((await send('1')).status).toBe(202);
    const limited = await send('1');
    expect(limited.status).toBe(429);
    expect(await limited.json()).toEqual({ message: 'too_many_requests' });
    expect(limited.headers.get('Retry-After')).toBe('60');
    expect((await send('2')).status).toBe(202);
  });

  it('数え先が使えないときは、制限を確かめずに処理を続ける', async () => {
    const broken: RateLimitStore = { hit: () => Promise.reject(new Error('valkey down')) };
    const { app, lines } = testApp();
    app.post(
      '/suggestions/store',
      fakeAuth,
      rateLimit(broken, { name: 'suggestion', limit: 0, windowSeconds: 60 }),
      (c) => c.json({ ok: true }, 202),
    );
    const res = await app.request('/api/suggestions/store', { method: 'POST' });
    expect(res.status).toBe(202);
    expect(lines).toContainEqual(expect.objectContaining({ level: 'warn', message: 'rate_limit_unavailable' }));
  });
});

describe('idempotency', () => {
  const setup = (store?: IdempotencyStore) => {
    const env = testApp();
    const handler = vi.fn();
    env.app.post(
      '/wear-records/store',
      fakeAuth,
      validate('createWearRecord'),
      idempotency(store ?? env.store),
      async (c) => {
        const result = (await handler()) as { status?: number; body?: unknown } | undefined;
        if (result?.status && result.status >= 400) {
          return c.json(result.body ?? {}, result.status as 400);
        }
        return c.json({ id: handler.mock.calls.length }, 200);
      },
    );
    const send = (key: string, user = '1') =>
      env.app.request(
        '/api/wear-records/store',
        json(
          { worn_on: '2026-12-24', region: 'tokyo', item_ids: [1] },
          { 'Idempotency-Key': key, 'X-Test-User': user },
        ),
      );
    return { ...env, handler, send };
  };

  it('同じキーには、最初の結果を返す（処理は 1 回だけ）', async () => {
    const { handler, send } = setup();
    const first = await send('key-1');
    expect(await first.json()).toEqual({ id: 1 });
    const second = await send('key-1');
    expect(second.status).toBe(200);
    expect(second.headers.get('Idempotent-Replayed')).toBe('true');
    expect(await second.json()).toEqual({ id: 1 });
    expect(handler).toHaveBeenCalledTimes(1);
    // ユーザーが違えば別のキー
    expect(await (await send('key-1', '2')).json()).toEqual({ id: 2 });
  });

  it('処理中の同じキーは 409（duplicated_request）', async () => {
    const { handler, send } = setup();
    let release: () => void = () => {};
    handler.mockImplementationOnce(() => new Promise<void>((resolve) => (release = resolve)));
    const first = send('key-2');
    await new Promise((resolve) => setTimeout(resolve, 0));
    const second = await send('key-2');
    expect(second.status).toBe(409);
    expect(await second.json()).toEqual({ message: 'duplicated_request' });
    release();
    expect((await first).status).toBe(200);
  });

  it('失敗したら、同じキーで再試行できる', async () => {
    const { handler, send } = setup();
    handler.mockImplementationOnce(() => Promise.reject(new Error('db down')));
    expect((await send('key-3')).status).toBe(500);
    handler.mockImplementationOnce(() => Promise.resolve({ status: 400, body: { message: 'invalid_item' } }));
    expect((await send('key-3')).status).toBe(400);
    const retried = await send('key-3');
    expect(retried.status).toBe(200);
    expect(retried.headers.get('Idempotent-Replayed')).toBeNull();
  });

  it('キーの形式は validate で確かめる（無ければ 400）', async () => {
    const { app } = setup();
    const res = await app.request(
      '/api/wear-records/store',
      json({ worn_on: '2026-12-24', region: 'tokyo', item_ids: [1] }),
    );
    expect(await res.json()).toEqual({
      message: 'validation_error',
      errors: [{ field: 'Idempotency-Key', code: 'required' }],
    });
  });

  it('保持先が使えないときは、冪等キーを確かめずに処理する', async () => {
    const broken: IdempotencyStore = {
      begin: () => Promise.reject(new Error('valkey down')),
      complete: () => Promise.reject(new Error('valkey down')),
      release: () => Promise.reject(new Error('valkey down')),
    };
    const { send, lines, handler } = setup(broken);
    expect((await send('key-4')).status).toBe(200);
    expect((await send('key-4')).status).toBe(200);
    expect(handler).toHaveBeenCalledTimes(2);
    expect(lines).toContainEqual(expect.objectContaining({ level: 'warn', message: 'idempotency_unavailable' }));
  });
});

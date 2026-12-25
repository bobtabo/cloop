import { describe, expect, it, vi } from 'vitest';

import type { Cache } from '../../application/port/cache';
import { ExternalServiceError, UnauthenticatedError } from '../../domain/error';
import { captureLogger } from '../../test/helpers';
import type { ExternalFetch } from '../external/fetch';
import { createAuthServerClient } from './auth-server-client';
import { cachedAccessTokenVerifier } from './cached-access-token-verifier';
import { refreshTokenGenerator } from './refresh-token';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function setup(response: () => Response) {
  const { logger, lines } = captureLogger();
  const fetch = vi.fn<ExternalFetch>(() => Promise.resolve(response()));
  const client = createAuthServerClient(
    { fetch, logger },
    { baseUrl: 'http://auth.example.test/_user_request_/', clientIdentifier: 'cloop', accessToken: 'client-token' },
  );
  return { client, fetch, lines };
}

describe('認可サーバーのクライアント', () => {
  it('JWT の発行：会員 ID にユーザー ID を渡し、クライアントのアクセストークンを Bearer で送る', async () => {
    const { client, fetch } = setup(() => json(200, { token: 'header.payload.signature' }));
    expect(await client.issue(42)).toBe('header.payload.signature');
    const [url, init, options] = fetch.mock.calls[0]!;
    expect(String(url)).toBe('http://auth.example.test/_user_request_/api/gate/issue?member=42');
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer client-token');
    expect(options).toMatchObject({ service: 'auth_server', retries: 1 });
  });

  it('JWT の検証：会員 ID と有効期限を返し、無効な JWT は 401', async () => {
    const valid = setup(() => json(200, { identifier: 'cloop', member: '42', payload: { exp: 1_900_000_000 } }));
    expect(await valid.client.verify('a.b.c')).toEqual({ userId: 42, expiresAt: 1_900_000_000 });
    expect(String(valid.fetch.mock.calls[0]![0])).toBe(
      'http://auth.example.test/_user_request_/api/gate/client/cloop/verify?token=a.b.c',
    );

    for (const status of [400, 401]) {
      const { client } = setup(() => json(status, { message: 'invalid' }));
      await expect(client.verify('a.b.c')).rejects.toBeInstanceOf(UnauthenticatedError);
    }
    const strange = setup(() => json(200, { member: 'A123', payload: { exp: 1 } }));
    await expect(strange.client.verify('a.b.c')).rejects.toBeInstanceOf(UnauthenticatedError);
  });

  it('アクセストークン・クライアント識別名の誤りは 503 にし、ログに error を出す', async () => {
    const issue = setup(() => json(401, { message: 'invalid_token' }));
    await expect(issue.client.issue(1)).rejects.toBeInstanceOf(ExternalServiceError);
    expect(issue.lines.find((line) => line.message === 'auth_server_misconfigured')).toMatchObject({
      level: 'error',
      operation: 'issue',
      status: 401,
    });
    const verify = setup(() => json(404, { message: 'client_not_found' }));
    await expect(verify.client.verify('a.b.c')).rejects.toBeInstanceOf(ExternalServiceError);
  });
});

describe('JWT の検証の結果のキャッシュ', () => {
  it('成功した結果を有効期限までキャッシュし、失敗は置かない', async () => {
    let now = new Date('2026-12-26T00:00:00Z');
    const exp = Math.floor(now.getTime() / 1000) + 600;
    const verify = vi.fn((token: string) =>
      token === 'good'
        ? Promise.resolve({ userId: 7, expiresAt: exp })
        : Promise.reject(new UnauthenticatedError('invalid_access_token')),
    );
    const entries = new Map<string, { value: unknown; ttl: number }>();
    const cache: Cache = {
      get: <T>(key: string) => Promise.resolve((entries.get(key)?.value as T) ?? null),
      set: (key, value, ttl) => Promise.resolve(void entries.set(key, { value, ttl })),
      delete: () => Promise.resolve(),
    };
    const cached = cachedAccessTokenVerifier({ verify }, cache, () => now);

    expect(await cached.verify('good')).toEqual({ userId: 7, expiresAt: exp });
    expect(await cached.verify('good')).toEqual({ userId: 7, expiresAt: exp });
    expect(verify).toHaveBeenCalledTimes(1);
    // キーは JWT のハッシュ、保持期間は JWT の残りの有効期限
    expect([...entries.entries()]).toEqual([
      [expect.stringMatching(/^access-token:[0-9a-f]{64}$/), expect.objectContaining({ ttl: 600 })],
    ]);

    await expect(cached.verify('bad')).rejects.toBeInstanceOf(UnauthenticatedError);
    await expect(cached.verify('bad')).rejects.toBeInstanceOf(UnauthenticatedError);
    expect(verify).toHaveBeenCalledTimes(3);

    // 有効期限を過ぎたら、キャッシュを使わずに検証し直す
    now = new Date((exp + 1) * 1000);
    verify.mockRejectedValueOnce(new UnauthenticatedError('invalid_access_token'));
    await expect(cached.verify('good')).rejects.toBeInstanceOf(UnauthenticatedError);
  });
});

describe('リフレッシュトークンの値', () => {
  it('毎回違う 256 ビットの値を作り、SHA-256 の 16 進数をハッシュにする', () => {
    const a = refreshTokenGenerator.generate();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(refreshTokenGenerator.generate()).not.toBe(a);
    expect(refreshTokenGenerator.hash('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});

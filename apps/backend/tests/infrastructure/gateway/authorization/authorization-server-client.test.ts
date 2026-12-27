/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it, vi } from 'vitest';

import { ExternalServiceError } from '../../../../src/errors/external-service-error';
import { captureLogger } from '../../../helpers/test-helpers';
import type { ExternalFetch } from '../../../../src/infrastructure/gateway/common/external-fetch';
import { AuthorizationServerClient } from '../../../../src/infrastructure/gateway/authorization/authorization-server-client';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function setup(response: () => Response) {
  const { logger, lines } = captureLogger();
  const fetch = vi.fn<ExternalFetch>(() => Promise.resolve(response()));
  const client = new AuthorizationServerClient(
    { fetch, logger },
    { baseUrl: 'http://auth.example.test/_user_request_/', clientIdentifier: 'cloop', accessToken: 'client-token' },
  );
  return { client, fetch, lines };
}

describe('認可サーバーのクライアント', () => {
  it('JWT の発行：会員 ID にユーザー ID を渡し、クライアントのアクセストークンを Bearer で送る', async () => {
    const { client, fetch } = setup(() => json(200, { message: 'SUCCESS', token: 'header.payload.signature' }));
    expect(await client.issue(42)).toBe('header.payload.signature');
    const [url, init, options] = fetch.mock.calls[0]!;
    expect(String(url)).toBe('http://auth.example.test/_user_request_/api/gate/issue?member=42');
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer client-token');
    expect(options).toMatchObject({ service: 'auth_server', retries: 1 });
  });

  it('JWT の検証：Payload の sub（または member）を会員 ID として返す', async () => {
    const payload = setup(() => json(200, { message: 'SUCCESS', iss: 'authorization', sub: '42', aud: 'cloop' }));
    expect(await payload.client.verify('a.b.c')).toEqual({ memberId: '42' });
    expect(String(payload.fetch.mock.calls[0]![0])).toBe(
      'http://auth.example.test/_user_request_/api/gate/client/cloop/verify?token=a.b.c',
    );
    const member = setup(() => json(200, { identifier: 'cloop', member: '43', payload: { sub: '43' } }));
    expect(await member.client.verify('a.b.c')).toEqual({ memberId: '43' });
  });

  it('発行・検証の失敗・形の誤った応答は 503 にし、ログに error を出す', async () => {
    const issue = setup(() => json(401, { message: 'invalid_token' }));
    await expect(issue.client.issue(1)).rejects.toBeInstanceOf(ExternalServiceError);
    expect(issue.lines.find((line) => line.message === 'auth_server_misconfigured')).toMatchObject({
      level: 'error',
      operation: 'issue',
      status: 401,
    });
    for (const response of [() => json(401, { message: 'jwt_invalid' }), () => json(200, { message: 'SUCCESS' })]) {
      const { client } = setup(response);
      await expect(client.verify('a.b.c')).rejects.toBeInstanceOf(ExternalServiceError);
    }
    const noToken = setup(() => json(200, { message: 'SUCCESS' }));
    await expect(noToken.client.issue(1)).rejects.toBeInstanceOf(ExternalServiceError);
  });
});

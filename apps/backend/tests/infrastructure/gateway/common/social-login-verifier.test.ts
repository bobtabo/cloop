/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import type { SocialAuthorization } from '../../../../src/domain/user/valueobject/social-authorization';
import { BusinessRuleError } from '../../../../src/errors/business-rule-error';
import { ExternalServiceError } from '../../../../src/errors/external-service-error';
import { captureLogger } from '../../../helpers/test-helpers';
import type { ExternalFetch } from '../../../../src/infrastructure/gateway/common/external-fetch';
import {
  type SocialLoginOptions,
  SocialLoginVerifier,
} from '../../../../src/infrastructure/gateway/common/social-login-verifier';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const authorization = (overrides: Partial<SocialAuthorization> = {}): SocialAuthorization => ({
  provider: 'google',
  platform: 'web',
  code: 'auth-code',
  codeVerifier: 'pkce-verifier',
  redirectUri: 'http://localhost:3001/auth/callback/google',
  nonce: 'nonce-1',
  ...overrides,
});

const options: SocialLoginOptions = {
  google: {
    web: { clientId: 'google-web', clientSecret: 'google-secret' },
    iosClientId: 'google-ios',
    androidClientId: null,
  },
  line: { channelId: '1234567890', channelSecret: 'line-secret' },
  amazon: { clientId: 'amazon-client', clientSecret: 'amazon-secret' },
};

/** URL ごとの応答を返す fetch の偽物。 */
function setup(routes: Record<string, (init: RequestInit) => Response>, overrides: Partial<SocialLoginOptions> = {}) {
  const { logger, lines } = captureLogger();
  const fetch = vi.fn<ExternalFetch>((input, init) => {
    const route = routes[String(input)];
    if (!route) throw new Error(`unexpected ${String(input)}`);
    return Promise.resolve(route(init));
  });
  const verifier = new SocialLoginVerifier({ fetch, logger }, { ...options, ...overrides });
  return { verifier, fetch, lines };
}

const form = (init: RequestInit) => Object.fromEntries(new URLSearchParams(init.body as string));

let keys: Awaited<ReturnType<typeof generateKeyPair>>;
let jwks: { keys: Record<string, unknown>[] };

beforeAll(async () => {
  keys = await generateKeyPair('RS256');
  jwks = { keys: [{ ...(await exportJWK(keys.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' }] };
});

const googleIdToken = (claims: Record<string, unknown> = {}, audience = 'google-web') =>
  new SignJWT({ nonce: 'nonce-1', email: 'u@example.test', picture: 'https://lh3.example.test/a.png', ...claims })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setIssuer('https://accounts.google.com')
    .setAudience(audience)
    .setSubject('google-sub')
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(keys.privateKey);

const googleRoutes = (idToken: string) => ({
  'https://oauth2.googleapis.com/token': () => json(200, { id_token: idToken, access_token: 'at' }),
  'https://www.googleapis.com/oauth2/v3/certs': () => json(200, jwks),
});

describe('Google', () => {
  it('認可コードを交換し、ID トークンの署名・発行者・aud・nonce を確かめる', async () => {
    const { verifier, fetch } = setup(googleRoutes(await googleIdToken()));
    expect(await verifier.verify(authorization())).toEqual({
      provider: 'google',
      providerUserId: 'google-sub',
      email: 'u@example.test',
      avatarUrl: 'https://lh3.example.test/a.png',
    });
    const [, init] = fetch.mock.calls[0]!;
    expect(form(init)).toEqual({
      grant_type: 'authorization_code',
      code: 'auth-code',
      code_verifier: 'pkce-verifier',
      redirect_uri: 'http://localhost:3001/auth/callback/google',
      client_id: 'google-web',
      client_secret: 'google-secret',
    });
  });

  it('スマホはシークレットなしで交換し、スマホのクライアント ID の aud を受け付ける', async () => {
    const { verifier, fetch } = setup(googleRoutes(await googleIdToken({}, 'google-ios')));
    await expect(verifier.verify(authorization({ platform: 'ios' }))).resolves.toMatchObject({
      providerUserId: 'google-sub',
    });
    expect(form(fetch.mock.calls[0]![1])).toMatchObject({ client_id: 'google-ios' });
    expect(form(fetch.mock.calls[0]![1])).not.toHaveProperty('client_secret');
    // 登録の無いスマホ（Android）は受け付けない
    await expect(verifier.verify(authorization({ platform: 'android' }))).rejects.toBeInstanceOf(BusinessRuleError);
  });

  it('nonce の不一致・ほかのクライアントの aud・署名の誤りは invalid_authorization', async () => {
    for (const idToken of [
      await googleIdToken({ nonce: 'other' }),
      await googleIdToken({}, 'someone-else'),
      `${(await googleIdToken()).slice(0, -4)}AAAA`,
    ]) {
      const { verifier } = setup(googleRoutes(idToken));
      await expect(verifier.verify(authorization())).rejects.toMatchObject({ code: 'invalid_authorization' });
    }
    const { verifier } = setup(googleRoutes(await googleIdToken()));
    await expect(verifier.verify(authorization({ nonce: null }))).rejects.toMatchObject({
      code: 'invalid_authorization',
    });
  });

  it('認可コードの誤り（invalid_grant）は invalid_authorization、クライアントの誤りは 503', async () => {
    const grant = setup({ 'https://oauth2.googleapis.com/token': () => json(400, { error: 'invalid_grant' }) });
    await expect(grant.verifier.verify(authorization())).rejects.toBeInstanceOf(BusinessRuleError);
    const client = setup({ 'https://oauth2.googleapis.com/token': () => json(401, { error: 'invalid_client' }) });
    await expect(client.verifier.verify(authorization())).rejects.toBeInstanceOf(ExternalServiceError);
    expect(client.lines.find((line) => line.message === 'social_auth_misconfigured')).toMatchObject({ level: 'error' });
  });
});

describe('LINE', () => {
  it('認可コードを交換し、検証 API で ID トークンと nonce を確かめる', async () => {
    const { verifier, fetch } = setup({
      'https://api.line.me/oauth2/v2.1/token': () => json(200, { id_token: 'line-id-token', access_token: 'at' }),
      'https://api.line.me/oauth2/v2.1/verify': () =>
        json(200, { sub: 'U123', aud: '1234567890', picture: 'https://profile.line-scdn.example.test/p' }),
    });
    expect(await verifier.verify(authorization({ provider: 'line' }))).toEqual({
      provider: 'line',
      providerUserId: 'U123',
      email: null,
      avatarUrl: 'https://profile.line-scdn.example.test/p',
    });
    expect(form(fetch.mock.calls[1]![1])).toEqual({
      id_token: 'line-id-token',
      client_id: '1234567890',
      nonce: 'nonce-1',
    });
  });

  it('検証 API が 400 なら invalid_authorization', async () => {
    const { verifier } = setup({
      'https://api.line.me/oauth2/v2.1/token': () => json(200, { id_token: 'line-id-token' }),
      'https://api.line.me/oauth2/v2.1/verify': () => json(400, { error: 'invalid_request' }),
    });
    await expect(verifier.verify(authorization({ provider: 'line' }))).rejects.toBeInstanceOf(BusinessRuleError);
  });
});

describe('Amazon', () => {
  it('認可コードを交換し、プロフィール API の user_id を使う（アバターは無い）', async () => {
    const { verifier, fetch } = setup({
      'https://api.amazon.com/auth/o2/token': () => json(200, { access_token: 'amazon-at' }),
      'https://api.amazon.com/user/profile': () =>
        json(200, { user_id: 'amzn1.account.X', name: '名前', email: 'a@example.test' }),
    });
    expect(await verifier.verify(authorization({ provider: 'amazon' }))).toEqual({
      provider: 'amazon',
      providerUserId: 'amzn1.account.X',
      email: 'a@example.test',
      avatarUrl: null,
    });
    expect(new Headers(fetch.mock.calls[1]![1].headers).get('Authorization')).toBe('Bearer amazon-at');
  });
});

describe('振り分け', () => {
  it('登録の無いプロバイダーは invalid_authorization、DB の列に入らないメールアドレスは null', async () => {
    const none = setup({}, { amazon: null });
    await expect(none.verifier.verify(authorization({ provider: 'amazon' }))).rejects.toMatchObject({
      code: 'invalid_authorization',
    });
    const { verifier } = setup(googleRoutes(await googleIdToken({ email: `${'a'.repeat(250)}@example.test` })));
    expect((await verifier.verify(authorization())).email).toBeNull();
  });
});

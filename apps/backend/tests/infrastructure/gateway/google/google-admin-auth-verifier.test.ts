/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { BusinessRuleError } from '../../../../src/errors/business-rule-error';
import type { ExternalFetch } from '../../../../src/infrastructure/gateway/common/external-fetch';
import { GoogleAdminAuthVerifier } from '../../../../src/infrastructure/gateway/google/google-admin-auth-verifier';
import type { GoogleOptions } from '../../../../src/infrastructure/gateway/google/google-auth-verifier';
import { captureLogger } from '../../../helpers/test-helpers';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const authorization = {
  code: 'auth-code',
  codeVerifier: 'pkce-verifier',
  redirectUri: 'http://localhost:3001/auth/callback',
  nonce: 'nonce-1',
};

const options: GoogleOptions = {
  web: { clientId: 'google-web', clientSecret: 'google-secret' },
  iosClientId: 'google-ios',
  androidClientId: null,
};

let keys: Awaited<ReturnType<typeof generateKeyPair>>;
let jwks: { keys: Record<string, unknown>[] };

beforeAll(async () => {
  keys = await generateKeyPair('RS256');
  jwks = { keys: [{ ...(await exportJWK(keys.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' }] };
});

const idToken = (claims: Record<string, unknown> = {}, audience = 'google-web') =>
  new SignJWT({
    nonce: 'nonce-1',
    email: 'admin@example.test',
    email_verified: true,
    name: '管理 太郎',
    picture: 'https://lh3.example.test/a.png',
    ...claims,
  })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setIssuer('https://accounts.google.com')
    .setAudience(audience)
    .setSubject('google-sub')
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(keys.privateKey);

function setup(token: string, google: GoogleOptions | null = options) {
  const { logger } = captureLogger();
  const fetch = vi.fn<ExternalFetch>((input) => {
    const url = String(input);
    if (url === 'https://oauth2.googleapis.com/token') return Promise.resolve(json(200, { id_token: token }));
    if (url === 'https://www.googleapis.com/oauth2/v3/certs') return Promise.resolve(json(200, jwks));
    throw new Error(`unexpected ${url}`);
  });
  return { verifier: new GoogleAdminAuthVerifier({ fetch, logger }, google), fetch };
}

const form = (init: RequestInit) => Object.fromEntries(new URLSearchParams(init.body as string));

describe('GoogleAdminAuthVerifier', () => {
  it('Web のクライアントで認可コードを交換し、確かめたメールアドレス・名前・アバターを返す', async () => {
    const { verifier, fetch } = setup(await idToken());
    await expect(verifier.verify(authorization)).resolves.toEqual({
      email: 'admin@example.test',
      name: '管理 太郎',
      avatarUrl: 'https://lh3.example.test/a.png',
    });
    expect(form(fetch.mock.calls[0]![1])).toMatchObject({
      code: 'auth-code',
      code_verifier: 'pkce-verifier',
      client_id: 'google-web',
      client_secret: 'google-secret',
    });
  });

  it('Google が確かめていないメールアドレスは null', async () => {
    for (const claims of [{ email_verified: false }, { email_verified: 'true' }, { email_verified: undefined }]) {
      const { verifier } = setup(await idToken(claims));
      await expect(verifier.verify(authorization)).resolves.toMatchObject({ email: null });
    }
  });

  it('スマホのクライアントの aud・nonce の不一致・Google の未設定は invalid_authorization', async () => {
    for (const token of [await idToken({}, 'google-ios'), await idToken({ nonce: 'other' })]) {
      const { verifier } = setup(token);
      await expect(verifier.verify(authorization)).rejects.toBeInstanceOf(BusinessRuleError);
    }
    const { verifier, fetch } = setup(await idToken(), null);
    await expect(verifier.verify(authorization)).rejects.toMatchObject({ code: 'invalid_authorization' });
    expect(fetch).not.toHaveBeenCalled();
  });
});

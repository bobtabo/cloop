/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import * as WebBrowser from 'expo-web-browser';

import {
  authorize,
  authorizeUrlOf,
  completeAuthorization,
  queryOf,
  type PendingAuthorization,
} from '../../../../src/features/auth/lib/authorization';
import { codeChallengeOf, toBase64Url } from '../../../../src/features/auth/lib/pkce';
import {
  googleRedirectUriFor,
  googleRedirectUriOf,
  isProviderAvailable,
} from '../../../../src/features/auth/lib/providers';

const PENDING: PendingAuthorization = {
  provider: 'google',
  state: 'state-1',
  codeVerifier: 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk',
  nonce: 'nonce-1',
  redirectUri: 'com.googleusercontent.apps.test-google:/oauthredirect',
};

describe('PKCE', () => {
  it('code_challenge は code_verifier の SHA-256 を base64url にしたもの（RFC 7636 の例）', async () => {
    await expect(codeChallengeOf(PENDING.codeVerifier)).resolves.toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });

  it('base64url はパディングを付けず、+ と / を使わない', () => {
    expect(toBase64Url(new Uint8Array([0xfb, 0xff]))).toBe('-_8');
    expect(toBase64Url(new Uint8Array([1, 2, 3]))).toBe('AQID');
  });
});

describe('プロバイダーの設定', () => {
  it('Google はクライアント ID を逆にしたスキームで戻る', () => {
    expect(googleRedirectUriOf('123-abc.apps.googleusercontent.com')).toBe(
      'com.googleusercontent.apps.123-abc:/oauthredirect',
    );
    expect(googleRedirectUriOf('')).toBe('');
  });

  it('Android の Google は、アプリリンク（https）を設定したときだけ使える（カスタムスキームは受け付けられないため）', () => {
    const id = '123-abc.apps.googleusercontent.com';
    expect(googleRedirectUriFor('android', id, '')).toBe('');
    expect(googleRedirectUriFor('android', id, 'cloop://auth/callback')).toBe('');
    expect(googleRedirectUriFor('android', id, 'https://app.example/auth/callback')).toBe(
      'https://app.example/auth/callback',
    );
    expect(googleRedirectUriFor('ios', id, '')).toBe('com.googleusercontent.apps.123-abc:/oauthredirect');
  });

  it('クライアント ID が無いプロバイダーは使えない', () => {
    expect(isProviderAvailable('google')).toBe(true);
    expect(isProviderAvailable('amazon')).toBe(false);
  });
});

describe('認可画面', () => {
  it('認可コードフロー + PKCE の URL を作る（OIDC では nonce も付ける）', async () => {
    const query = queryOf(await authorizeUrlOf(PENDING));
    expect(query).toEqual({
      response_type: 'code',
      client_id: 'test-google.apps.googleusercontent.com',
      redirect_uri: PENDING.redirectUri,
      scope: 'openid email profile',
      state: 'state-1',
      code_challenge: 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
      code_challenge_method: 'S256',
      nonce: 'nonce-1',
    });
  });

  it('戻ってきた認可コードを、API に送る形にする', () => {
    expect(completeAuthorization(PENDING, `${PENDING.redirectUri}?code=c%2F1&state=state-1`)).toEqual({
      type: 'authorized',
      authorization: {
        provider: 'google',
        platform: 'ios',
        code: 'c/1',
        code_verifier: PENDING.codeVerifier,
        redirect_uri: PENDING.redirectUri,
        nonce: 'nonce-1',
      },
    });
  });

  it('値の中の「=」で切らない', () => {
    expect(queryOf('cloop://auth/callback?code=a%3Db=c&state=s')).toEqual({ code: 'a=b=c', state: 's' });
  });

  it('state が違えば失敗、拒否されたらキャンセル、コードが無ければ失敗にする', () => {
    expect(completeAuthorization(PENDING, `${PENDING.redirectUri}?code=c&state=other`)).toEqual({ type: 'failed' });
    expect(completeAuthorization(PENDING, `${PENDING.redirectUri}?error=access_denied&state=state-1`)).toEqual({
      type: 'cancelled',
    });
    expect(completeAuthorization(PENDING, `${PENDING.redirectUri}?state=state-1`)).toEqual({ type: 'failed' });
  });
});

describe('authorize', () => {
  it('クライアント ID が設定されていないプロバイダーは、認可画面を開かずに失敗にする', async () => {
    await expect(authorize('amazon')).resolves.toEqual({ type: 'failed' });
    expect(WebBrowser.openAuthSessionAsync).not.toHaveBeenCalled();
  });
});

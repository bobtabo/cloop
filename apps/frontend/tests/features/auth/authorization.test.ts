/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { beforeEach, describe, expect, it } from 'vitest';

import { beginAuthorization, CALLBACK_PATH, completeAuthorization } from '../../../src/features/auth/lib/authorization';
import { codeChallengeOf } from '../../../src/features/auth/lib/pkce';
import { isProviderAvailable } from '../../../src/features/auth/lib/providers';

const REDIRECT_URI = `${window.location.origin}${CALLBACK_PATH}`;

/** 認可画面の URL を開き、クエリを取り出す。 */
async function begin(...args: Parameters<typeof beginAuthorization>) {
  const url = new URL(await beginAuthorization(...args));
  return { url, params: url.searchParams };
}

/** 認可画面から戻った URL のクエリを作る。 */
const callback = (values: Record<string, string>) => new URLSearchParams(values);

beforeEach(() => {
  sessionStorage.clear();
});

describe('認可画面を開く', () => {
  it('Google は state・PKCE（S256）・nonce を付け、戻り先は Web アプリのコールバック', async () => {
    const { url, params } = await begin('google', 'login', '/login');
    expect(`${url.origin}${url.pathname}`).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(params.get('response_type')).toBe('code');
    expect(params.get('client_id')).toBe('google-client');
    expect(params.get('redirect_uri')).toBe(REDIRECT_URI);
    expect(params.get('scope')).toBe('openid email profile');
    expect(params.get('code_challenge_method')).toBe('S256');
    expect(params.get('state')).toMatch(/^[\w-]{43}$/);
    expect(params.get('nonce')).toMatch(/^[\w-]{43}$/);

    // 戻ったときに送る code_verifier から、開いたときの code_challenge が作れる
    const result = completeAuthorization(callback({ state: params.get('state')!, code: 'auth-code' }));
    expect(result.type).toBe('authorized');
    if (result.type !== 'authorized') return;
    expect(await codeChallengeOf(result.authorization.code_verifier)).toBe(params.get('code_challenge'));
    expect(result.authorization).toEqual({
      provider: 'google',
      platform: 'web',
      code: 'auth-code',
      code_verifier: result.authorization.code_verifier,
      redirect_uri: REDIRECT_URI,
      nonce: params.get('nonce'),
    });
  });

  it('Amazon は OIDC ではないため nonce を付けない', async () => {
    const { params } = await begin('amazon', 'link', '/mypage');
    expect(params.has('nonce')).toBe(false);
    const result = completeAuthorization(callback({ state: params.get('state')!, code: 'auth-code' }));
    expect(result.type).toBe('authorized');
    if (result.type !== 'authorized') return;
    expect(result.authorization.provider).toBe('amazon');
    expect(result.authorization).not.toHaveProperty('nonce');
  });

  it('開くたびに state・PKCE の値を作り直す', async () => {
    const first = await begin('line', 'login', '/login');
    const second = await begin('line', 'login', '/login');
    expect(first.params.get('state')).not.toBe(second.params.get('state'));
    expect(first.params.get('code_challenge')).not.toBe(second.params.get('code_challenge'));
  });

  it('クライアント ID が設定されていないプロバイダーは使えない', () => {
    expect(isProviderAvailable('google')).toBe(true);
    expect(isProviderAvailable('amazon')).toBe(false);
  });
});

describe('認可画面から戻る', () => {
  it('state が一致しなければ、不正な応答として失敗にする', async () => {
    await begin('google', 'login', '/login');
    expect(completeAuthorization(callback({ state: 'other', code: 'auth-code' })).type).toBe('failed');
  });

  it('覚えておいた値は 1 回しか使えない', async () => {
    const { params } = await begin('google', 'login', '/login');
    const query = callback({ state: params.get('state')!, code: 'auth-code' });
    expect(completeAuthorization(query).type).toBe('authorized');
    expect(completeAuthorization(query)).toEqual({ type: 'failed', pending: null });
  });

  it('覚えておいた値の形が違えば（目的が不明など）、失敗にする', async () => {
    const { params } = await begin('google', 'withdraw', '/mypage');
    const stored = JSON.parse(sessionStorage.getItem('cloop.pending-authorization')!) as Record<string, unknown>;
    sessionStorage.setItem('cloop.pending-authorization', JSON.stringify({ ...stored, purpose: 'unknown' }));
    expect(completeAuthorization(callback({ state: params.get('state')!, code: 'auth-code' }))).toEqual({
      type: 'failed',
      pending: null,
    });
  });

  it('キャンセル（access_denied）はエラーにせず、元の画面を返す', async () => {
    const { params } = await begin('line', 'link', '/mypage');
    const result = completeAuthorization(callback({ state: params.get('state')!, error: 'access_denied' }));
    expect(result.type).toBe('cancelled');
    expect(result.pending?.returnTo).toBe('/mypage');
  });

  it('プロバイダーのエラー・認可コードがないときは失敗にする', async () => {
    const first = await begin('google', 'login', '/login');
    expect(completeAuthorization(callback({ state: first.params.get('state')!, error: 'server_error' })).type).toBe(
      'failed',
    );
    const second = await begin('google', 'login', '/login');
    expect(completeAuthorization(callback({ state: second.params.get('state')! })).type).toBe('failed');
  });
});

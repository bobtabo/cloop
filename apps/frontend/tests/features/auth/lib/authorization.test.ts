/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

const load = async () => {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', 'google-web');
  return import('@/features/auth/lib/authorization');
};

describe('Google の認可', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('PKCE・state・nonce を付けた認可画面の URL を作り、戻ってきた値をログインの本文にする', async () => {
    const { beginAuthorization, completeAuthorization } = await load();
    const url = new URL(await beginAuthorization());
    expect(`${url.origin}${url.pathname}`).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    const params = url.searchParams;
    expect(params.get('client_id')).toBe('google-web');
    expect(params.get('redirect_uri')).toBe(`${window.location.origin}/auth/callback`);
    expect(params.get('scope')).toBe('openid email profile');
    expect(params.get('code_challenge_method')).toBe('S256');
    expect(params.get('code_challenge')).toMatch(/^[A-Za-z0-9_-]{43}$/);

    const result = completeAuthorization(new URLSearchParams({ code: 'auth-code', state: params.get('state')! }));
    expect(result).toEqual({
      type: 'authorized',
      authorization: {
        code: 'auth-code',
        code_verifier: expect.stringMatching(/^[A-Za-z0-9_-]{64}$/),
        redirect_uri: `${window.location.origin}/auth/callback`,
        nonce: params.get('nonce'),
      },
    });
    expect(completeAuthorization(new URLSearchParams({ code: 'auth-code', state: params.get('state')! }))).toEqual({
      type: 'failed',
    });
  });

  it('state が違えば失敗、キャンセルは cancelled', async () => {
    const { beginAuthorization, completeAuthorization } = await load();
    await beginAuthorization();
    expect(completeAuthorization(new URLSearchParams({ code: 'auth-code', state: 'other' }))).toEqual({
      type: 'failed',
    });
    const state = new URL(await beginAuthorization()).searchParams.get('state')!;
    expect(completeAuthorization(new URLSearchParams({ error: 'access_denied', state }))).toEqual({
      type: 'cancelled',
    });
  });
});

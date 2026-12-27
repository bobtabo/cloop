/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { fakeAuthDeps } from '../../helpers/auth-fakes';
import { testApp } from '../../helpers/test-helpers';
import { LoginSession } from '../../../src/presentation/http/login-session';
import { LoginSessionStore } from '../../../src/presentation/http/login-session-store';
import { SESSION_COOKIE_NAME, USER_COOKIE_NAME } from '../../../src/presentation/http/session-cookie';

const authorization = (provider: string, code: string, platform = 'ios') => ({
  provider,
  platform,
  code,
  code_verifier: 'verifier',
  redirect_uri: 'cloop://auth/callback',
  nonce: 'nonce',
});

/** ログイン状態の認証で組み、Google でログインしたユーザー（ID 1）を用意する。 */
async function setup() {
  const now = () => new Date('2026-12-26T10:00:00+09:00');
  const auth = fakeAuthDeps(now);
  const { app, lines, deps } = testApp({ auth, authenticate: undefined, now });
  const login = await app.request('/api/auth/login', send('POST', authorization('google', 'code-g1')));
  const { access_token: token, user_id: userId } = (await login.json()) as { access_token: string; user_id: number };
  const call = (path: string, method = 'GET', body?: unknown, headers: Record<string, string> = {}) =>
    app.request(
      path,
      send(method, body, { Authorization: `Bearer ${token}`, 'X-User-Id': String(userId), ...headers }),
    );
  return { app, auth, lines, deps, call };
}

function send(method: string, body?: unknown, headers: Record<string, string> = {}) {
  return {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  };
}

describe('利用設定', () => {
  it('初期値を返し、楽観排他ロックで保存する', async () => {
    const { call } = await setup();
    expect(await (await call('/api/settings')).json()).toEqual({
      region: null,
      temperature_tendency: 'normal',
      lifestyle: null,
      version: 0,
    });
    const body = { region: 'tokyo', temperature_tendency: 'cold_sensitive', lifestyle: 'desk_work', version: 0 };
    expect((await call('/api/settings/update', 'PUT', body)).status).toBe(200);
    expect(await (await call('/api/settings')).json()).toEqual({ ...body, version: 1 });

    const conflict = await call('/api/settings/update', 'PUT', body);
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toEqual({ message: 'version_conflict' });
    // 活動地域は必須。ライフスタイルは未設定に戻せる
    expect((await call('/api/settings/update', 'PUT', { ...body, region: null, version: 1 })).status).toBe(400);
    expect((await call('/api/settings/update', 'PUT', { ...body, lifestyle: null, version: 1 })).status).toBe(200);
  });
});

describe('認証プロバイダー', () => {
  it('すべての種類の連携の状態と、ログイン中のプロバイダーを返す', async () => {
    const { call } = await setup();
    expect(await (await call('/api/providers')).json()).toEqual({
      data: [
        { provider: 'google', linked: true, is_current: true, linked_at: '2026-12-26T10:00:00+09:00' },
        { provider: 'line', linked: false, is_current: false, linked_at: null },
        { provider: 'amazon', linked: false, is_current: false, linked_at: null },
      ],
    });
  });

  it('追加：紐付いていなければ紐付け、紐付き済みは成功、別のアカウント・同じ種類は 409', async () => {
    const { call, app } = await setup();
    const added = await call('/api/providers/store', 'POST', authorization('line', 'code-l1'));
    expect(added.status).toBe(200);
    expect(await added.json()).toEqual({
      provider: 'line',
      linked: true,
      is_current: false,
      linked_at: '2026-12-26T10:00:00+09:00',
    });
    expect((await call('/api/providers/store', 'POST', authorization('line', 'code-l1'))).status).toBe(200);

    const sameKind = await call('/api/providers/store', 'POST', authorization('line', 'code-l2'));
    expect(sameKind.status).toBe(409);
    expect(await sameKind.json()).toEqual({ message: 'provider_already_linked' });

    // 別のアカウント（Amazon で登録したユーザー 2）に紐付いたプロバイダー
    await app.request('/api/auth/login', send('POST', authorization('amazon', 'code-a1')));
    const another = await call('/api/providers/store', 'POST', authorization('amazon', 'code-a1'));
    expect(another.status).toBe(409);
    expect(await another.json()).toEqual({ message: 'provider_linked_to_another_user' });

    const invalid = await call('/api/providers/store', 'POST', authorization('amazon', 'bad-code'));
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toEqual({ message: 'invalid_authorization' });
  });

  it('解除：最後の 1 つは 409、連携していなければ 404。ログイン中のプロバイダーも解除できる', async () => {
    const { call } = await setup();
    const last = await call('/api/providers/google/delete', 'DELETE');
    expect(last.status).toBe(409);
    expect(await last.json()).toEqual({ message: 'last_provider' });
    expect((await call('/api/providers/line/delete', 'DELETE')).status).toBe(404);
    expect((await call('/api/providers/twitter/delete', 'DELETE')).status).toBe(400);

    await call('/api/providers/store', 'POST', authorization('line', 'code-l1'));
    expect((await call('/api/providers/google/delete', 'DELETE')).status).toBe(200);
    const states = (await (await call('/api/providers')).json()) as {
      data: { provider: string; is_current: boolean }[];
    };
    // 解除したプロバイダーは、ログイン中として扱わない
    expect(states.data.filter((s) => s.is_current)).toEqual([]);
    expect((await call('/api/auth/me')).status).toBe(200);
  });
});

describe('DELETE /api/auth/me/delete', () => {
  it('再認証のうえで DB のユーザーを消し、画像・キャッシュの後片付けを送る', async () => {
    const { call, auth, lines } = await setup();
    // ほかの端末の、別の JWT のログイン状態
    await new LoginSessionStore(auth.sessionCache, () => new Date()).start(new LoginSession(1, 'jwt-other', 'google'));
    const response = await call('/api/auth/me/delete', 'DELETE', authorization('google', 'code-g1'));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ message: 'SUCCESS' });
    expect(auth.jobQueue.cleanupMessages).toEqual([{ kind: 'account_cleanup', userId: 1, requestId: 'req-test' }]);
    expect(auth.store.providers).toEqual([]);
    // すべての端末のログイン状態を、その場で消す
    expect(auth.sessionCache.liveKeys()).toEqual([]);
    expect(lines.some((line) => line.message === 'account_deleted')).toBe(true);
    // ログイン状態も消えるため、同じ JWT では使えない
    expect((await call('/api/settings')).status).toBe(401);
    expect((await call('/api/providers')).status).toBe(401);
    expect((await call('/api/providers/google/delete', 'DELETE')).status).toBe(401);
    expect((await call('/api/auth/me/delete', 'DELETE', authorization('google', 'code-g1'))).status).toBe(401);
  });

  it('このアカウントのものでないプロバイダーでの再認証は 400、後片付けを送れなければ何も消さない（503）', async () => {
    const { call, auth } = await setup();
    const other = await call('/api/auth/me/delete', 'DELETE', authorization('google', 'code-someone'));
    expect(other.status).toBe(400);
    expect(await other.json()).toEqual({ message: 'invalid_authorization' });

    const { ExternalServiceError } = await import('../../../src/errors/external-service-error');
    auth.jobQueue.failWith = new ExternalServiceError('sqs');
    expect((await call('/api/auth/me/delete', 'DELETE', authorization('google', 'code-g1'))).status).toBe(503);
    expect(auth.store.providers).toHaveLength(1);
    expect(auth.jobQueue.cleanupMessages).toEqual([]);
  });

  it('Web アプリは、ログイン状態のクッキーを消す', async () => {
    const { app } = await setup();
    const response = await app.request(
      '/api/auth/me/delete',
      send('DELETE', authorization('google', 'code-g1', 'web'), {
        Cookie: `${SESSION_COOKIE_NAME}=jwt-1; ${USER_COOKIE_NAME}=1`,
        Origin: 'https://web.example.test',
        'X-Requested-With': 'XMLHttpRequest',
      }),
    );
    expect(response.status).toBe(200);
    for (const name of [SESSION_COOKIE_NAME, USER_COOKIE_NAME]) {
      const cookie = response.headers.getSetCookie().find((c) => c.startsWith(`${name}=`));
      expect(cookie).toContain('Max-Age=0');
      expect(cookie).toContain('Path=/api');
    }
  });
});

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createHash } from 'node:crypto';

import { expect, type Page, test } from '@playwright/test';

import { json, ME, mockApi, SETTINGS } from './support/api';

/**
 * Google の認可画面を差し替え、ユーザーが認可した（またはキャンセルした）として Web アプリへ戻します。
 *
 * @param page - ページ
 * @param query - 戻すときのクエリ（state は認可画面に渡された値をそのまま返す）
 * @returns 認可画面に渡されたクエリ
 */
async function mockGoogle(page: Page, query: Record<string, string> = { code: 'e2e-code' }) {
  const received: URLSearchParams[] = [];
  await page.route('https://accounts.google.com/**', async (route) => {
    const params = new URL(route.request().url()).searchParams;
    received.push(params);
    const back = new URL(params.get('redirect_uri')!);
    back.search = new URLSearchParams({ state: params.get('state')!, ...query }).toString();
    await route.fulfill({ status: 302, headers: { Location: back.toString() } });
  });
  return received;
}

/** ログインの API が成功したらログイン中になる、API の差し替え。 */
async function mockLogin(page: Page, isNewUser: boolean) {
  let loggedIn = false;
  const bodies: unknown[] = [];
  const api = await mockApi(page, {
    handlers: {
      'GET /auth/me': (route) => (loggedIn ? json(route, 200, ME) : json(route, 401, { message: 'unauthenticated' })),
      'POST /auth/login': (route) => {
        bodies.push(route.request().postDataJSON());
        loggedIn = true;
        return json(route, 200, { is_new_user: isNewUser });
      },
      'GET /settings': (route) => json(route, 200, isNewUser ? { ...SETTINGS, region: null } : SETTINGS),
    },
  });
  return { ...api, bodies };
}

test.describe('ソーシャルログイン', () => {
  test('Google でログインすると、認可コードと PKCE の値を送り、ホームへ移る', async ({ page }) => {
    const received = await mockGoogle(page);
    const { bodies } = await mockLogin(page, false);
    await page.goto('/login');
    await page.getByRole('button', { name: 'Googleでログイン' }).click();

    await expect(page).toHaveURL(/\/home$/);
    await expect(page.getByRole('heading', { name: 'ホーム', level: 1 })).toBeVisible();
    const [authorize] = received;
    expect(authorize?.get('client_id')).toBe('e2e-google-client');
    expect(authorize?.get('code_challenge_method')).toBe('S256');
    expect(bodies).toEqual([
      expect.objectContaining({
        provider: 'google',
        platform: 'web',
        code: 'e2e-code',
        redirect_uri: authorize?.get('redirect_uri'),
        nonce: authorize?.get('nonce'),
      }),
    ]);
    // 送った code_verifier の S256 が、認可画面に渡した code_challenge と一致する
    const verifier = (bodies[0] as { code_verifier: string }).code_verifier;
    expect(verifier).toMatch(/^[\w-]{43,128}$/);
    expect(createHash('sha256').update(verifier).digest('base64url')).toBe(authorize?.get('code_challenge'));
  });

  test('はじめてのログインなら、マイページで活動地域の設定を案内する', async ({ page }) => {
    await mockGoogle(page);
    await mockLogin(page, true);
    await page.goto('/login');
    await page.getByRole('button', { name: 'Googleでログイン' }).click();

    await expect(page).toHaveURL(/\/mypage\?setup=1$/);
    await expect(page.getByRole('region', { name: 'はじめての設定' })).toBeVisible();
    await page.getByRole('button', { name: 'あとで設定する' }).click();
    await expect(page).toHaveURL(/\/home$/);
  });

  test('認可画面でキャンセルしたら、エラーにせずにログイン画面へ戻る', async ({ page }) => {
    await mockGoogle(page, { error: 'access_denied' });
    const { calls } = await mockLogin(page, false);
    await page.goto('/login');
    await page.getByRole('button', { name: 'Googleでログイン' }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('button', { name: 'Googleでログイン' })).toBeVisible();
    await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0);
    expect(calls).not.toContain('POST /auth/login');
  });

  test('クライアント ID が設定されていないプロバイダーは押せない', async ({ page }) => {
    await mockApi(page, { loggedIn: false });
    await page.goto('/login');
    await expect(page.getByRole('button', { name: 'Googleでログイン' })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'LINEでログイン' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Amazonでログイン' })).toBeDisabled();
  });

  test('ログイン画面から、利用規約とプライバシーポリシーを開ける', async ({ page }) => {
    await mockApi(page, { loggedIn: false });
    await page.goto('/login');
    await page.getByRole('link', { name: '利用規約' }).click();
    await expect(page.getByRole('heading', { name: '利用規約', level: 1 })).toBeVisible();
    await page.goto('/login');
    await page.getByRole('link', { name: 'プライバシーポリシー' }).click();
    await expect(page.getByRole('heading', { name: 'プライバシーポリシー', level: 1 })).toBeVisible();
  });
});

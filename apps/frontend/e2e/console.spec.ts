/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { expect, type Page, test } from '@playwright/test';

// Google の認可画面と Admin API の代わりに応答し、ログインの流れを確かめる（バックエンドは動かさない）
async function mockAdminLogin(page: Page, { admin = true } = {}) {
  let loggedIn = false;
  const logins: unknown[] = [];
  await page.route('https://accounts.google.com/**', (route) => {
    const url = new URL(route.request().url());
    const callback = new URL(url.searchParams.get('redirect_uri')!);
    callback.search = new URLSearchParams({ code: 'e2e-code', state: url.searchParams.get('state')! }).toString();
    return route.fulfill({ status: 302, headers: { Location: callback.toString() } });
  });
  await page.route('**/api/admin/auth/**', (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const json = (status: number, body: unknown) => route.fulfill({ status, json: body });
    if (path.endsWith('/login')) {
      logins.push(request.postDataJSON());
      if (!admin) return json(401, { message: 'not_admin' });
      loggedIn = true;
      return json(200, { name: '管理 太郎', avatar_url: null });
    }
    if (path.endsWith('/logout')) {
      loggedIn = false;
      return json(200, { message: 'SUCCESS' });
    }
    return loggedIn ? json(200, { name: '管理 太郎', avatar_url: null }) : json(401, { message: 'unauthenticated' });
  });
  return { logins };
}

test('Google でログインしてホームへ進み、メニューで画面を移り、ログアウトで戻る', async ({ page }) => {
  const { logins } = await mockAdminLogin(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Admin Console' })).toBeVisible();

  await page.getByRole('button', { name: 'Google でログイン' }).click();
  await expect(page).toHaveURL(/\/home$/);
  expect(logins).toEqual([
    expect.objectContaining({ code: 'e2e-code', redirect_uri: expect.stringMatching(/\/auth\/callback$/) }),
  ]);
  await expect(page.getByRole('button', { name: 'アカウントメニュー' })).toContainText('管理 太郎');
  await expect(page.getByRole('heading', { name: 'ホーム', level: 1 })).toBeVisible();
  await expect(page).toHaveTitle('ホーム | cloop Admin Console');

  const menu = page.getByRole('navigation', { name: 'メインメニュー' });
  await menu.getByRole('button', { name: 'ユーザー管理' }).click();
  await menu.getByRole('link', { name: '管理者一覧' }).click();
  await expect(page).toHaveURL(/\/admins$/);
  await expect(page.getByRole('heading', { name: '管理者一覧', level: 1 })).toBeVisible();
  await expect(menu.getByRole('link', { name: '管理者一覧' })).toHaveAttribute('aria-current', 'page');

  // 読み込み直しても、いまの画面の親のメニューを開いている
  await page.reload();
  await expect(menu.getByRole('button', { name: 'ユーザー管理' })).toHaveAttribute('aria-expanded', 'true');

  await page.getByRole('button', { name: 'アカウントメニュー' }).click();
  await page.getByRole('menuitem', { name: 'ログアウト' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Admin Console' })).toBeVisible();
});

test('ログインしていなければ、ホームを開いてもログインの画面へ戻る', async ({ page }) => {
  await mockAdminLogin(page);
  await page.goto('/home');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Admin Console' })).toBeVisible();
});

test('管理者として登録されていなければ、ログインできない', async ({ page }) => {
  await mockAdminLogin(page, { admin: false });
  await page.goto('/');
  await page.getByRole('button', { name: 'Google でログイン' }).click();
  await expect(page.getByText('管理者として登録されていないため、ログインできません。')).toBeVisible();
  await page.getByRole('link', { name: 'ログインの画面へ戻る' }).click();
  await expect(page.getByRole('heading', { name: 'Admin Console' })).toBeVisible();
});

test('メニューに無い画面は、見つからない', async ({ page }) => {
  const response = await page.goto('/unknown');
  expect(response?.status()).toBe(404);
});

test('利用規約・プライバシーポリシーは、ログインしなくても開ける', async ({ page }) => {
  await page.goto('/terms');
  await expect(page.getByRole('heading', { name: '利用規約' })).toBeVisible();
  await page.goto('/privacy');
  await expect(page.getByRole('heading', { name: 'プライバシーポリシー' })).toBeVisible();
});

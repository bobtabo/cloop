/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { expect, type Page, test } from '@playwright/test';

// Google の認可画面と Admin API の代わりに応答し、ログインの流れを確かめる（バックエンドは動かさない）
type Me = { name: string; avatar_url: null; role: string; status: string };

const OPERATOR: Me = { name: '管理 太郎', avatar_url: null, role: 'operator', status: 'active' };

async function mockAdminLogin(page: Page, { active = true, me = OPERATOR } = {}) {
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
      if (!active) return json(403, { message: 'account_not_active' });
      loggedIn = true;
      return json(200, me);
    }
    if (path.endsWith('/logout')) {
      loggedIn = false;
      return json(200, { message: 'SUCCESS' });
    }
    return loggedIn ? json(200, me) : json(401, { message: 'unauthenticated' });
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
  await menu.getByRole('button', { name: 'コンテンツ管理' }).click();
  await menu.getByRole('link', { name: 'お知らせ' }).click();
  await expect(page).toHaveURL(/\/announcements$/);
  await expect(page.getByRole('heading', { name: 'お知らせ', level: 1 })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'お知らせ' })).toHaveAttribute('aria-current', 'page');

  // 読み込み直しても、いまの画面の親のメニューを開いている
  await page.reload();
  await expect(menu.getByRole('button', { name: 'コンテンツ管理' })).toHaveAttribute('aria-expanded', 'true');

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

test('利用できないアカウントは、ログインできない', async ({ page }) => {
  await mockAdminLogin(page, { active: false });
  await page.goto('/');
  await page.getByRole('button', { name: 'Google でログイン' }).click();
  await expect(page.getByText('このアカウントは利用できません。')).toBeVisible();
  await page.getByRole('link', { name: 'ログインの画面へ戻る' }).click();
  await expect(page.getByRole('heading', { name: 'Admin Console' })).toBeVisible();
});

test('初めてログインしたアカウント（利用申請中）は、ホームだけを使え、承認を待つことを知らせる', async ({ page }) => {
  await mockAdminLogin(page, { me: { ...OPERATOR, role: 'guest', status: 'pending' } });
  await page.goto('/');
  await page.getByRole('button', { name: 'Google でログイン' }).click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByText('利用申請中です。')).toBeVisible();
  const menu = page.getByRole('navigation', { name: 'メインメニュー' });
  await expect(menu.getByRole('link', { name: 'ユーザー管理' })).toHaveCount(0);
  await page.goto('/users');
  await expect(page.getByText('この画面を使う権限がありません。')).toBeVisible();
});

test('Administrator は、利用申請の画面で承認できる', async ({ page }) => {
  await mockAdminLogin(page, { me: { ...OPERATOR, role: 'administrator' } });
  let pending = [
    {
      id: 3,
      email: 'new@example.test',
      name: '新人 花子',
      avatar_url: null,
      role: 'guest',
      status: 'pending',
      created_at: '2026-06-01T09:05:00+09:00',
      last_login_at: '2026-06-01T09:05:00+09:00',
    },
  ];
  const decisions: unknown[] = [];
  await page.route('**/api/admin/staffs**', (route) => {
    const request = route.request();
    if (request.method() === 'POST') {
      decisions.push({ path: new URL(request.url()).pathname, body: request.postDataJSON() });
      const [account] = pending;
      pending = [];
      return route.fulfill({ status: 200, json: { ...account, role: 'operator', status: 'active' } });
    }
    return route.fulfill({
      status: 200,
      json: { data: pending, pager: { current_page: 1, last_page: 1, per_page: 20, total: pending.length } },
    });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Google でログイン' }).click();
  const menu = page.getByRole('navigation', { name: 'メインメニュー' });
  await menu.getByRole('button', { name: 'アカウント管理' }).click();
  await menu.getByRole('link', { name: '利用申請' }).click();
  await expect(page).toHaveURL(/\/approvals$/);
  await expect(page).toHaveTitle('利用申請 | cloop Admin Console');
  await page.getByRole('button', { name: '新人 花子 さんを承認' }).click();
  await expect(page.getByText('新人 花子 さんの利用申請を承認しました。')).toBeVisible();
  await expect(page.getByText('利用申請はありません。')).toBeVisible();
  expect(decisions).toEqual([{ path: '/api/admin/staffs/3/approvals/store', body: { result: 'approved' } }]);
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

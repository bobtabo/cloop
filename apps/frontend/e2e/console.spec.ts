/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { expect, test } from '@playwright/test';

test('ログインからホームへ進み、メニューで画面を移り、ログアウトで戻る', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Admin Console' })).toBeVisible();

  await page.getByRole('link', { name: 'Google でログイン' }).click();
  await expect(page).toHaveURL(/\/home$/);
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

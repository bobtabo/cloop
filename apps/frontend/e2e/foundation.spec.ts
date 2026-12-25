import { expect, test } from '@playwright/test';

import { json, mockApi } from './support/api';

test.describe('ログインの状態', () => {
  test('ログインしていなければ、ログイン画面へ移る', async ({ page }) => {
    await mockApi(page, { loggedIn: false });
    await page.goto('/home');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'cloop' })).toBeVisible();
    // 開いたときにログインしていないのは普通のため、ログインが切れた案内は出さない
    await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0);
  });

  test('ログイン済みなら、入り口からホームへ移り、タブで画面を移れる', async ({ page }) => {
    await mockApi(page);
    await page.goto('/');
    await expect(page).toHaveURL(/\/home$/);
    const nav = page.getByRole('navigation', { name: 'メインメニュー' });
    await expect(nav.getByRole('link', { name: 'ホーム' })).toHaveAttribute('aria-current', 'page');

    await nav.getByRole('link', { name: 'クローゼット' }).click();
    await expect(page).toHaveURL(/\/closet$/);
    await expect(page.getByRole('heading', { name: 'クローゼット', level: 1 })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'クローゼット' })).toHaveAttribute('aria-current', 'page');
  });

  test('ページを読み込み直しても、クッキーで JWT を取り直してログインを続ける', async ({ page }) => {
    const { calls } = await mockApi(page);
    await page.goto('/history');
    await expect(page.getByRole('heading', { name: '着用履歴', level: 1 })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: '着用履歴', level: 1 })).toBeVisible();
    expect(calls.filter((call) => call === 'POST /auth/refresh')).toHaveLength(2);
  });

  test('ログインの状態を確かめられなかったら、再試行できる', async ({ page }) => {
    let available = false;
    await mockApi(page, {
      handlers: {
        'POST /auth/refresh': (route) =>
          available
            ? json(route, 200, { access_token: 'e2e-access-token' })
            : json(route, 503, { message: 'service_unavailable' }),
      },
    });
    await page.goto('/home');
    await expect(page.getByRole('main').getByRole('alert')).toContainText('ログインの状態を確かめられませんでした');
    available = true;
    await page.getByRole('button', { name: '再試行' }).click();
    await expect(page.getByRole('heading', { name: 'ホーム', level: 1 })).toBeVisible();
  });
});

test('ログイン画面でも、ログインの状態を確かめられなかったら再試行できる', async ({ page }) => {
  let available = false;
  await mockApi(page, {
    handlers: {
      'POST /auth/refresh': (route) =>
        available ? json(route, 200, { access_token: 'e2e-access-token' }) : route.abort('internetdisconnected'),
    },
  });
  await page.goto('/login');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('ログインの状態を確かめられませんでした');
  available = true;
  await page.getByRole('button', { name: '再試行' }).click();
  await expect(page).toHaveURL(/\/home$/);
});

test.describe('ログアウト', () => {
  test('確認のダイアログのあとにログアウトし、ログイン画面へ移る', async ({ page }) => {
    const { calls } = await mockApi(page);
    await page.goto('/mypage');
    await page.getByRole('button', { name: 'ログアウト' }).click();

    const dialog = page.getByRole('dialog', { name: 'ログアウト' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'ログアウトする' }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText('ログアウトしました')).toBeVisible();
    expect(calls).toContain('POST /auth/logout');
  });

  test('確認のダイアログは Esc キーで閉じ、ログアウトしない', async ({ page }) => {
    const { calls } = await mockApi(page);
    await page.goto('/mypage');
    await page.getByRole('button', { name: 'ログアウト' }).click();
    await expect(page.getByRole('dialog', { name: 'ログアウト' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'ログアウト' })).toBeHidden();
    expect(calls).not.toContain('POST /auth/logout');
  });
});

test.describe('通信の切断', () => {
  test('オフラインのあいだは知らせ、送信のボタンを押せない', async ({ page, context }) => {
    await mockApi(page);
    await page.goto('/mypage');
    await page.getByRole('button', { name: 'ログアウト' }).click();
    const submit = page.getByRole('dialog').getByRole('button', { name: 'ログアウトする' });
    await expect(submit).toBeEnabled();

    await context.setOffline(true);
    await expect(page.getByText(/オフラインです/)).toBeVisible();
    await expect(submit).toBeDisabled();

    await context.setOffline(false);
    await expect(page.getByText(/オフラインです/)).toBeHidden();
    await expect(submit).toBeEnabled();
  });
});

test.describe('レイアウト', () => {
  test('PC の広い画面では、1 カラムを中央に最大幅で置く', async ({ page, isMobile }) => {
    test.skip(isMobile, 'PC の画面幅だけで確かめる');
    await mockApi(page);
    await page.goto('/home');
    const main = page.getByRole('main');
    await expect(page.getByRole('heading', { name: 'ホーム', level: 1 })).toBeVisible();
    const box = (await main.boundingBox())!;
    const width = page.viewportSize()!.width;
    expect(box.width).toBeLessThanOrEqual(480);
    expect(Math.abs(box.x - (width - box.x - box.width))).toBeLessThanOrEqual(1);
  });
});

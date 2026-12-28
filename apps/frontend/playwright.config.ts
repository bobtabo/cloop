/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { defineConfig, devices } from '@playwright/test';

/**
 * E2E で配信する Web アプリのポート。
 * API の URL も同じオリジンにして、通信の差し替えで応答する。
 */
export const E2E_PORT = 3100;

// Web アプリの E2E（#52）、ビルドした静的エクスポートに対して動かし、API は通信の差し替えで偽物にする
// ビルドは test:e2e が行う（NEXT_PUBLIC_API_BASE_URL を E2E のオリジンにする）
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://127.0.0.1:${E2E_PORT}`,
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: `node scripts/serve-static.mjs ${E2E_PORT}`,
    url: `http://127.0.0.1:${E2E_PORT}/login`,
    reuseExistingServer: !process.env.CI,
  },
});

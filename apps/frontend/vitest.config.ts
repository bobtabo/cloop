/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

// 画面の部品・Hooks の単体テスト（#52）、E2E（e2e/）は Playwright で動かす
export default defineConfig({
  oxc: { jsx: { runtime: 'automatic' } },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['./tests/setup.ts'],
    restoreMocks: true,
    // ソーシャルログインのクライアント ID（Amazon は未設定のときの表示を確かめるため、設定しない）
    env: { NEXT_PUBLIC_GOOGLE_CLIENT_ID: 'google-client', NEXT_PUBLIC_LINE_CHANNEL_ID: 'line-channel' },
  },
});

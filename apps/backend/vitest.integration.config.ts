/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { defineConfig } from 'vitest/config';

// 結合テスト（MySQL・Valkey を使う。#52）。使い方: pnpm --filter @cloop/backend test:integration
// 接続先は環境変数。ローカルは apps/backend/.env を読み、DB をテスト用（cloop_test）、Valkey の論理 DB を 15 に替える。
// CI は ci.yml の integration のジョブが環境変数を渡す。
export default defineConfig({
  test: {
    include: ['src/**/*.integration.test.ts'],
    globalSetup: ['src/test/integration/global-setup.ts'],
    setupFiles: ['src/test/integration/env.ts'],
    // 同じ DB・Valkey を使うため、ファイルを並べて動かさない
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
});

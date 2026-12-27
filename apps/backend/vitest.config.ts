/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { defineConfig } from 'vitest/config';

// 単体テスト（DB・Valkey を使わない）。結合テストは vitest.integration.config.ts。
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    exclude: ['tests/**/*.integration.test.ts', 'node_modules/**'],
  },
});

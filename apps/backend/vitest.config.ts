import { defineConfig } from 'vitest/config';

// 単体テスト（DB・Valkey を使わない）。結合テストは vitest.integration.config.ts。
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    exclude: ['src/**/*.integration.test.ts', 'node_modules/**'],
  },
});

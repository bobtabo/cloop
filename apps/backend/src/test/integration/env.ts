/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// 結合テストの環境変数（globalSetup とテストの両方で読み込む）。
// ローカルは .env を読み、開発用の DB・Valkey を壊さないよう、テスト用の DB・Valkey の論理 DB に替える。
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const envFile = fileURLToPath(new URL('../../../.env', import.meta.url));
if (!process.env.CI && existsSync(envFile)) {
  process.loadEnvFile(envFile);
}
process.env.APP_ENV = 'test';
process.env.DB_NAME = process.env.TEST_DB_NAME ?? (process.env.CI ? process.env.DB_NAME : 'cloop_test');
process.env.VALKEY_DB = process.env.TEST_VALKEY_DB ?? '15';

if (!process.env.DB_NAME?.endsWith('_test')) {
  // テストは DB のデータを消すため、テスト用の DB（名前が _test で終わる）でなければ止める
  throw new Error(`結合テストの DB は名前が _test で終わるものにしてください: ${process.env.DB_NAME}`);
}

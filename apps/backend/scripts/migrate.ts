/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// マイグレーションを DB に適用する（#22）。使い方: pnpm --filter @cloop/backend db:migrate
// drizzle-kit migrate は失敗時にエラーの内容を表示しないため、drizzle-orm の migrate() を使い、エラーを出力する。
// 接続先は環境変数（DB_HOST・DB_PORT・DB_NAME・DB_USER・DB_PASSWORD）。ローカルは apps/backend/.env を読む。
import { fileURLToPath } from 'node:url';

import { drizzle } from 'drizzle-orm/mysql2';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import mysql from 'mysql2/promise';

import {
  applySessionSettings,
  connectionConfigFromEnv,
  connectionOptions,
} from '../src/infrastructure/persistence/connection';

const migrationsFolder = fileURLToPath(new URL('../drizzle', import.meta.url));

/**
 * マイグレーションを、まだ適用していないものから順に適用します。
 *
 * @param env - 環境変数（接続先を読む）
 */
export async function runMigrations(env: NodeJS.ProcessEnv = process.env): Promise<void> {
  const connection = await mysql.createConnection({
    ...connectionOptions(connectionConfigFromEnv(env)),
  });
  await applySessionSettings(connection);
  try {
    await migrate(drizzle(connection), { migrationsFolder });
  } finally {
    await connection.end();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    await runMigrations();
    console.log(`✅ マイグレーションを適用しました（${process.env.DB_NAME}）`);
  } catch (error) {
    // MySQL の DDL は取り消せない。途中で失敗したら、適用された文を手で戻してから再実行する（#22）
    console.error('❌ マイグレーションの適用に失敗しました');
    console.error(error);
    process.exit(1);
  }
}

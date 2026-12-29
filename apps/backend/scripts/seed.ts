/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// 開発・検証用のデータを投入する（#22）、使い方: pnpm --filter @cloop/backend db:seed
// seeds/ の SQL をファイル名の順に実行し、SEED_ADMIN_EMAIL があれば管理者を入れる、本番（APP_ENV=production）では動かさない
// 全環境に必要な初期データは、シードではなくマイグレーション（drizzle-kit generate --custom）に書く
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import mysql from 'mysql2/promise';

import {
  applySessionSettings,
  connectionConfigFromEnv,
  connectionOptions,
} from '../src/infrastructure/persistence/connection';

const seedsDir = fileURLToPath(new URL('../seeds/', import.meta.url));

if (process.env.APP_ENV === 'production') {
  console.error('❌ 本番ではシードを投入しません');
  process.exit(1);
}

const env = process.env;
const connection = await mysql.createConnection({
  ...connectionOptions(connectionConfigFromEnv(env)),
  multipleStatements: true,
});
await applySessionSettings(connection);
try {
  const files = (await readdir(seedsDir)).filter((file) => file.endsWith('.sql')).sort();
  for (const file of files) {
    await connection.query(await readFile(new URL(file, `file://${seedsDir}`), 'utf8'));
    console.log(`✅ ${file}`);
  }
  // 管理サイトにログインできる管理者（Google のメールアドレス）を入れる、個人のメールアドレスはコミットしないため .env に書く
  const adminEmail = env.SEED_ADMIN_EMAIL?.trim();
  if (adminEmail) {
    await connection.query('INSERT INTO admins (email) VALUES (?) ON DUPLICATE KEY UPDATE email = email', [adminEmail]);
    console.log('✅ 管理者（SEED_ADMIN_EMAIL）');
  }
} catch (error) {
  console.error('❌ シードの投入に失敗しました');
  console.error(error);
  process.exitCode = 1;
} finally {
  await connection.end();
}

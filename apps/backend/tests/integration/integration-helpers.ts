/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Redis } from 'ioredis';
import type { RowDataPacket } from 'mysql2/promise';

import { createValkeyClient } from '../../src/infrastructure/storage/valkey/valkey-client';
import { connectionConfigFromEnv } from '../../src/infrastructure/persistence/connection';
import { createDatabase } from '../../src/infrastructure/persistence/database';

/**
 * テスト用の DB に接続します（env.ts で替えた環境変数を使います、DB・Valkey 以外の設定は要りません）。
 *
 * @returns Drizzle の DB と、接続のプール
 */
export const connectTestDatabase = () => createDatabase(connectionConfigFromEnv(process.env));

/**
 * テスト用の Valkey（論理 DB 15）に接続します。
 *
 * @returns Valkey のクライアント
 */
export const connectTestValkey = (): Redis =>
  createValkeyClient(
    {
      host: process.env.VALKEY_HOST ?? '127.0.0.1',
      port: Number(process.env.VALKEY_PORT ?? 6379),
      db: Number(process.env.VALKEY_DB ?? 15),
    },
    { lazyConnect: false },
  );

/**
 * テーブルのデータをすべて消します（マイグレーションの履歴は残します）。
 * テストごとの初期化に使います。
 *
 * @param pool - 接続のプール
 */
export async function truncateAll(pool: ReturnType<typeof connectTestDatabase>['pool']): Promise<void> {
  // FOREIGN_KEY_CHECKS は接続ごとの設定のため、1 つの接続でまとめて行う
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.query<RowDataPacket[]>(
      "SELECT table_name AS name FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name <> '__drizzle_migrations'",
    );
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const { name } of rows) {
      await connection.query(`TRUNCATE TABLE \`${String(name)}\``);
    }
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');
  } finally {
    connection.release();
  }
}

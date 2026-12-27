/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// 結合テストの前に、テスト用の DB を空にして、全マイグレーションを空の DB から適用する（#22・#52）。
import mysql from 'mysql2/promise';

import { runMigrations } from '../../scripts/migrate';
import { connectionConfigFromEnv, connectionOptions } from '../../src/infrastructure/persistence/connection';

/**
 * 結合テストの前に、テスト用の DB を空にして、全マイグレーションを空の DB から適用します（#22・#52）。
 */
export default async function setup(): Promise<void> {
  await import('./env');
  const connection = await mysql.createConnection(connectionOptions(connectionConfigFromEnv(process.env)));
  try {
    const [rows] = await connection.query<mysql.RowDataPacket[]>(
      'SELECT table_name AS name FROM information_schema.tables WHERE table_schema = DATABASE()',
    );
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const { name } of rows) {
      await connection.query(`DROP TABLE \`${String(name)}\``);
    }
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');
  } finally {
    await connection.end();
  }
  await runMigrations(process.env);
}

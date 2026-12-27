/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// Drizzle Kit の設定（#22）。スキーマは DBML から生成する（pnpm --filter @cloop/backend db:schema）。
// generate・check は DB に接続しない。DB への適用は scripts/migrate.ts（pnpm db:migrate）で行う。
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'mysql',
  schema: './src/infrastructure/model/index.ts',
  out: './drizzle',
  dbCredentials: {
    host: process.env.DB_HOST ?? '127.0.0.1',
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? 'cloop',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'cloop',
  },
});

import { handle } from '@hono/aws-lambda';

import { bootstrap } from './bootstrap';

// 実行環境ごとに 1 回だけ設定を読み、アプリを組み立てる（コールドスタートのとき）
const { app } = await bootstrap();

/** API Gateway → Lambda の入口（LocalStack・AWS）。 */
export const handler = handle(app);

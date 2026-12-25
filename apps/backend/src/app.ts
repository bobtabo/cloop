import { Hono } from 'hono';

/** API のアプリ。ルートは各実装 Issue で足す（パスはすべて /api から始める。#31）。 */
export const app = new Hono().basePath('/api');

app.get('/health', (c) => c.json({ status: 'ok' }));

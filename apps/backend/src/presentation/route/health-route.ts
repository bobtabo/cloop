/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';

import type { AppEnv } from '../http/env';

/**
 * ヘルスチェック（認証なし）。
 * プロセスが応答できることだけを返す（DB・Valkey は見ない）。
 */
export const healthRoute = new Hono<AppEnv>().get('/health', (c) => c.json({ status: 'ok' }));

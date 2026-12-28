/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Config } from './config';

/**
 * AWS の SDK のクライアントの共通の設定を作ります。
 * ローカルは LocalStack に向けます（AWS_ENDPOINT_URL）。
 *
 * @param config - AWS の設定
 * @param endpoint - 接続先の URL（AWS では null）
 * @returns クライアントの設定
 */
export function awsClientOptions(config: Config['aws'], endpoint: string | null) {
  const base = { region: config.region, maxAttempts: 2 };
  return endpoint
    ? { ...base, endpoint, forcePathStyle: true, credentials: { accessKeyId: 'test', secretAccessKey: 'test' } }
    : base;
}

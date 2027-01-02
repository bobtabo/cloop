/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createMiddleware } from 'hono/factory';
import { secureHeaders } from 'hono/secure-headers';

import type { AppEnv } from '../http/env';

/**
 * API のレスポンスのセキュリティヘッダー（#29）を付けるミドルウェアを作ります。
 * API は JSON だけを返すため、読み込み・埋め込みをすべて禁じます。
 * Web アプリの画面のヘッダー（CSP など）は CloudFront で付けます（#29、ここの対象外）。
 *
 * @returns ミドルウェア
 */
export const securityHeaders = () => {
  const headers = secureHeaders({
    contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
    strictTransportSecurity: 'max-age=31536000; includeSubDomains',
    xContentTypeOptions: 'nosniff',
    xFrameOptions: 'DENY',
    referrerPolicy: 'no-referrer',
    crossOriginResourcePolicy: 'same-site',
    removePoweredBy: true,
  });
  return createMiddleware<AppEnv>(async (c, next) => {
    await headers(c, next);
    // ユーザーごとのデータを、途中のキャッシュに残さない（誰が見てもよい応答だけ、ハンドラーが Cache-Control を決める）
    if (!c.res.headers.has('Cache-Control')) c.header('Cache-Control', 'no-store');
  });
};

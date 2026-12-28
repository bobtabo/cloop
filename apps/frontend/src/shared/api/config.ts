/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/** ローカルのバックエンド（pnpm backend）の API。 */
const LOCAL_API_BASE_URL = 'http://localhost:8787/api';

/**
 * API の URL（末尾の `/api` まで）。
 * ビルドのときの環境変数 NEXT_PUBLIC_API_BASE_URL で決める。
 * 静的エクスポートのため、値はビルドした JavaScript に埋め込まれる（秘密の値は入れない）。
 */
export const apiBaseUrl: string = process.env.NEXT_PUBLIC_API_BASE_URL || LOCAL_API_BASE_URL;

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type ApiClient, createApiClient } from '@cloop/api';

import { apiBaseUrl } from './config';

/** 管理サイトの API クライアント（クッキーを送り、CSRF 対策のヘッダーを付ける）。 */
export const api: ApiClient = createApiClient({ baseUrl: apiBaseUrl, platform: 'web' });

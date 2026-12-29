/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/** ローカルのバックエンドの API の URL。 */
const LOCAL_API_BASE_URL = 'http://localhost:8787/api';

/** API の URL（末尾の /api まで）。 */
export const apiBaseUrl: string = process.env.NEXT_PUBLIC_API_BASE_URL || LOCAL_API_BASE_URL;

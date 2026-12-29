/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createContext } from 'react';

import type { AdminAccount } from '../types/admin-account';

/** ログイン中のアカウント（管理サイトの枠の中だけで使う）。 */
export const AdminAccountContext = createContext<AdminAccount | null>(null);

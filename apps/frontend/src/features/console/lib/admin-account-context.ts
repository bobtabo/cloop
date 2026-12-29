/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';
import { createContext } from 'react';

/** ログイン中のアカウント（管理サイトの枠の中だけで使う）。 */
export const AdminAccountContext = createContext<components['schemas']['ManagementAccountMe'] | null>(null);

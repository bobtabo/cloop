/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { StaffStatus } from '@cloop/shared';

import type { BadgeTone } from '@/shared/components';

/** 利用状態ごとのバッジの色。 */
export const STAFF_STATUS_TONE: Record<StaffStatus, BadgeTone> = {
  pending: 'amber',
  active: 'green',
  rejected: 'gray',
  suspended: 'red',
};

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApiError } from '@cloop/api';

import type { ItemSummary } from './api-item';

/** 絞り込みを変えてから読み込むまでの時間（キーワードを打っているあいだは読み込まない）。 */
export const FILTER_DELAY_MS = 250;

/** 1 回に読み込む件数。 */
export const CLOSET_PAGE_SIZE = 30;

/** 一覧の読み込みの状態。 */
export type ClosetState =
  | { type: 'loading' }
  | { type: 'error'; error: ApiError }
  | { type: 'loaded'; items: ItemSummary[]; nextCursor: string | null };

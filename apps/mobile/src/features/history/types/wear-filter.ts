/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApiError } from '@cloop/api';
import { addDays } from '@cloop/shared';

import type { PickedItem } from '@/features/closet';

import { parseDate, shiftMonth, toDateString } from './date';
import type { WearRecord, WearScene } from './wear-record';

/** 一度に読み込む着用履歴の数。 */
export const WEAR_PAGE_SIZE = 30;

/** 期間の絞り込み。 */
export const wearPeriods = ['すべて', '今月', '先月', '今年'] as const;
export type WearPeriod = (typeof wearPeriods)[number];

/** 着用履歴の絞り込みの条件。 */
export type WearFilter = {
  period: WearPeriod;
  /** 着用シーン（選んだもののいずれか、空なら指定しない） */
  scenes: readonly WearScene[];
  /** 着用したアイテム（選んだもののいずれかを着用した履歴、空なら指定しない） */
  items: readonly PickedItem[];
};

/** 絞り込まない条件。 */
export const NO_WEAR_FILTER: WearFilter = { period: 'すべて', scenes: [], items: [] };

/** 一覧の読み込みの状態。 */
export type WearHistoryState =
  | { type: 'loading' }
  | { type: 'error'; error: ApiError }
  | { type: 'loaded'; records: WearRecord[]; nextCursor: string | null };

/**
 * 期間を、着用日の From・To にします。
 *
 * @param period - 期間
 * @param today - 今日の日付
 * @returns 着用日の From・To（指定しないなら空）
 * @author satoshi.nagashiba@gmail.com
 */
export function periodRange(period: WearPeriod, today: string): { from?: string; to?: string } {
  if (period === 'すべて') return {};
  const current = parseDate(today);
  if (period === '今年') return { from: toDateString(current.year, 1, 1), to: toDateString(current.year, 12, 31) };
  const month = period === '今月' ? current : shiftMonth(current, -1);
  const next = shiftMonth(month, 1);
  return {
    from: toDateString(month.year, month.month, 1),
    to: addDays(toDateString(next.year, next.month, 1), -1),
  };
}

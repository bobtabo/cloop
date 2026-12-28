/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { PickedItem } from '@/features/closet';

import type { SceneCode } from './wear-record';

/** 着用履歴の絞り込みの条件。 */
export type WearFilter = {
  /** 着用日の From（空なら指定しない）。 */
  from: string;
  /** 着用日の To（空なら指定しない）。 */
  to: string;
  scenes: readonly SceneCode[];
  items: readonly PickedItem[];
};

/** 絞り込まない条件。 */
export const NO_WEAR_FILTER: WearFilter = { from: '', to: '', scenes: [], items: [] };

/**
 * 絞り込みの条件があるかを返します。
 *
 * @param filter - 絞り込みの条件
 * @returns 条件があるか
 * @author satoshi.nagashiba@gmail.com
 */
export const isWearFiltered = (filter: WearFilter): boolean =>
  filter.from !== '' || filter.to !== '' || filter.scenes.length > 0 || filter.items.length > 0;

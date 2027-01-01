/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { StaffOperationType } from '@cloop/shared';

import { DEFAULT_STAFF_LIMIT } from './staff-list-dto';

/**
 * アカウントへの操作の履歴の一覧の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffOperationListDto {
  /** ログイン状態のアカウントの ID。 */
  accountId = 0;
  /** 操作で絞る（null はすべて）。 */
  operation: StaffOperationType | null = null;
  /** 操作されたアカウントで絞る（null はすべて）。 */
  staffId: number | null = null;
  limit = DEFAULT_STAFF_LIMIT;
  page = 1;
}

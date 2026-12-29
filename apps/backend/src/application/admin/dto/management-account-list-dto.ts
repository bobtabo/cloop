/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ManagementAccountStatus } from '@cloop/shared';

/** 1 ページの件数の既定。 */
export const DEFAULT_MANAGEMENT_ACCOUNT_LIMIT = 10;

/**
 * 管理サイトのアカウントの一覧の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ManagementAccountListDto {
  /** ログイン状態のアカウントの ID。 */
  accountId = 0;
  /** 利用状態で絞る（null はすべて）。 */
  status: ManagementAccountStatus | null = null;
  limit = DEFAULT_MANAGEMENT_ACCOUNT_LIMIT;
  page = 1;
}

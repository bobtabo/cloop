/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { StaffRole } from '@cloop/shared';

/**
 * アカウントの権限の変更の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffUpdateDto {
  /** ログイン状態のアカウント（操作する人）の ID。 */
  accountId = 0;
  /** 権限を変えるアカウントの ID。 */
  id = 0;
  /** 変えたあとの権限。 */
  role: StaffRole = 'operator';
}

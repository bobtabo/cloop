/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApprovalResult } from '@cloop/shared';

/**
 * 管理サイトからの利用承認の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ManagementAccountApproveDto {
  /** ログイン状態のアカウント（承認者）の ID。 */
  accountId = 0;
  /** 承認・拒否するアカウントの ID。 */
  id = 0;
  result: ApprovalResult = 'approved';
}

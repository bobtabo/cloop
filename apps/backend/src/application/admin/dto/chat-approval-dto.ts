/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApprovalResult } from '@cloop/shared';

/**
 * チャットからの利用承認の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ChatApprovalDto {
  /** 承認・拒否するアカウントの ID。 */
  accountId = 0;
  result: ApprovalResult = 'approved';
  /** ボタンを押した人のチャットの利用者 ID。 */
  chatUserId = '';
  /** 結果を返信する URL。 */
  responseUrl = '';
  /** ボタンを押した日時（UNIX 時間の秒、分からなければ null）。 */
  pressedAt: number | null = null;
}

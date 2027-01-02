/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApprovalDecidedReply } from './approval-reply';

/** 利用申請を削除で終えたときの、通知の書き換えの内容。 */
export type ApprovalDeletedState = {
  kind: 'deleted';
  /** 削除したアカウントの名前。 */
  accountName: string;
  /** 削除した人の名前。 */
  operatorName: string;
  deletedAt: Date;
};

/** 管理サイトで利用申請を決めたときに、チャットの通知を書き換える内容（承認・拒否、または削除）。 */
export type ApprovalMessageState = ApprovalDecidedReply | ApprovalDeletedState;

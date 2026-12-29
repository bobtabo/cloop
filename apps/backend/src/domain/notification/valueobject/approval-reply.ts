/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApprovalResult } from '@cloop/shared';

/** 承認・拒否した（通知のメッセージを結果に書き換える）。 */
export type ApprovalDecidedReply = {
  kind: 'decided';
  result: ApprovalResult;
  /** 申請したアカウントの、画面に出す名前。 */
  accountName: string;
  /** 承認者の、画面に出す名前。 */
  approverName: string;
  decidedAt: Date;
};

/**
 * チャットの承認・拒否の操作への返信。
 * 承認・拒否できなかったとき（権限が無い・すでに決まっている・アカウントが無い）は、押した人にだけ知らせる。
 */
export type ApprovalReply =
  ApprovalDecidedReply | { kind: 'insufficient_role' } | { kind: 'already_decided' } | { kind: 'not_found' };

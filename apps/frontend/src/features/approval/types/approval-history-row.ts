/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApprovalChannel, ApprovalResult } from '@cloop/shared';

// API ができるまでの、モックの画面で使う型

/** 一覧の絞り込み。 */
export type ApprovalHistoryFilter = 'all' | ApprovalResult;

/** 承認履歴の 1 行。 */
export type ApprovalHistoryRow = {
  /** 記録 ID */
  id: number;
  /** 承認・拒否したアカウントの名前 */
  staffName: string;
  /** 承認・拒否したアカウントのメールアドレス */
  staffEmail: string;
  /** 結果 */
  result: ApprovalResult;
  /** 承認者の名前（最初の管理者の登録のコマンドは null） */
  approverName: string | null;
  /** 操作した場所 */
  channel: ApprovalChannel;
  /** 承認日時 */
  decidedAt: string;
};

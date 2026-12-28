/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { JobType } from './job';

/**
 * SQS に送るメッセージ。
 * ジョブの中身は Valkey にあり、メッセージはジョブを指すだけにする。
 */
export type JobMessage = {
  jobId: string;
  userId: number;
  type: JobType;
  /** 登録した API のリクエスト ID（ログを追えるようにする、#49）。 */
  requestId?: string;
};

/**
 * 退会したユーザーの画像・キャッシュを消すメッセージ（#30）。
 * 画像解析などのジョブ（Valkey に状態を持つ）とは違い、状態を持たず、ユーザー ID だけを持つ。
 */
export type AccountCleanupMessage = { kind: 'account_cleanup'; userId: number; requestId?: string };

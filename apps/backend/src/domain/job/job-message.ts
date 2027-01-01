/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ApprovalResult } from '@cloop/shared';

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

/**
 * 管理サイトの利用申請を通知するメッセージ（#230）。
 * 初回ログインで登録したアカウントの ID だけを持つ。
 */
export type ApprovalRequestMessage = { kind: 'approval_request'; accountId: number; requestId?: string };

/**
 * チャット（Slack）の承認・拒否のボタンの操作を処理するメッセージ（#230）。
 * 署名を確かめた操作の内容を持ち、承認者の確認・承認・結果の返信はワーカーで行う。
 */
export type ApprovalInteractionMessage = {
  kind: 'approval_interaction';
  /** 承認・拒否するアカウントの ID。 */
  accountId: number;
  result: ApprovalResult;
  /** ボタンを押した人のチャットの利用者 ID。 */
  chatUserId: string;
  /** 結果を返信する URL（操作ごとにチャットが発行する）。 */
  responseUrl: string;
  /** ボタンを押した日時（UNIX 時間の秒、署名を確かめたリクエストの日時）。 */
  pressedAt?: number;
  requestId?: string;
};

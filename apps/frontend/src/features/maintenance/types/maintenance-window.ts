/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// API ができるまでの、モックの画面で使う型

/** メンテナンスの状態。 */
export type MaintenanceStatus = 'scheduled' | 'running' | 'done' | 'cancelled';

/** 1 回のメンテナンス。 */
export type MaintenanceWindow = {
  /** メンテナンス ID */
  id: number;
  /** 予約したか（すぐに開始したものは false） */
  scheduled: boolean;
  /** 開始日時 */
  startAt: string;
  /** 終了日時（予定、解除するまで続けるときは null） */
  endAt: string | null;
  /** スマホアプリに出す文言 */
  message: string;
  /** 状態 */
  status: MaintenanceStatus;
  /** 登録した管理者 */
  createdBy: string;
};

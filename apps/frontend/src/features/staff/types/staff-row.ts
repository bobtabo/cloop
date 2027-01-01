/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { StaffRole, StaffStatus } from '@cloop/shared';

// API ができるまでの、モックの画面で使う型

/** 一覧の絞り込み。 */
export type StaffFilter = 'all' | StaffStatus;

/** 一覧の 1 行のアカウント。 */
export type StaffRow = {
  /** アカウント ID */
  id: number;
  /** 名前 */
  name: string;
  /** メールアドレス */
  email: string;
  /** 権限 */
  role: StaffRole;
  /** 利用状態 */
  status: StaffStatus;
  /** 最終ログイン日時 */
  lastLoginAt: string;
  /** ログイン中のアカウント自身か */
  self: boolean;
};

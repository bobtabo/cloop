/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Provider, Region } from '@cloop/shared';

// API ができるまでの、モックの画面で使う型

/** 利用者の利用状態。 */
export type UserStatus = 'active' | 'suspended';

/** 一覧の絞り込み。 */
export type UserFilter = 'all' | UserStatus;

/** 利用停止の記録。 */
export type UserSuspension = {
  /** 理由 */
  reason: string;
  /** 停止した日時 */
  at: string;
  /** 停止した管理者 */
  by: string;
};

/** 一覧の 1 行の利用者。 */
export type UserRow = {
  /** 利用者 ID */
  id: number;
  /** ニックネーム */
  nickname: string;
  /** ログインに使ったサービス */
  provider: Provider;
  /** 地域 */
  region: Region;
  /** 利用状態 */
  status: UserStatus;
  /** 登録日時 */
  registeredAt: string;
  /** 最後に使った日時 */
  lastActiveAt: string;
  /** 利用停止の記録（停止していなければ null） */
  suspension: UserSuspension | null;
};

/** 利用者への操作の記録。 */
export type UserOperationLog = {
  /** 日時 */
  at: string;
  /** 操作した管理者 */
  staff: string;
  /** 操作 */
  action: string;
  /** 内容 */
  detail: string;
};

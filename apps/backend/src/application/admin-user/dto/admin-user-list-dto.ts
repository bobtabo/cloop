/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserStatus } from '@cloop/shared';

/** 利用者の一覧の、1 ページの件数の既定値。 */
export const DEFAULT_ADMIN_USER_LIMIT = 10;

/**
 * 管理サイトの利用者の一覧の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminUserListDto {
  /** ログイン状態の管理サイトのアカウントの ID。 */
  accountId = 0;
  /** キーワード（ユーザー ID・連携のメールアドレス、null は絞らない）。 */
  keyword: string | null = null;
  /** 利用状態で絞る（null はすべて）。 */
  status: UserStatus | null = null;
  limit = DEFAULT_ADMIN_USER_LIMIT;
  page = 1;
}

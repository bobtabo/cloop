/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { DEFAULT_ADMIN_USER_LIMIT } from './admin-user-list-dto';

/**
 * 利用者への操作の履歴の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserOperationListDto {
  /** ログイン状態の管理サイトのアカウントの ID。 */
  accountId = 0;
  /** 利用者のユーザー ID。 */
  id = 0;
  limit = DEFAULT_ADMIN_USER_LIMIT;
  page = 1;
}

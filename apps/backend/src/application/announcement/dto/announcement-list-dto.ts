/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AnnouncementStatus } from '@cloop/shared';

/**
 * 管理サイトのお知らせの一覧の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AnnouncementListDto {
  /** ログイン状態の管理サイトのアカウントの ID。 */
  accountId = 0;
  /** 公開の状態で絞る（null はすべて）。 */
  status: AnnouncementStatus | null = null;
  limit = 10;
  page = 1;
}

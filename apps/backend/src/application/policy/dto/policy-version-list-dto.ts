/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { PolicyKind } from '@cloop/shared';

/**
 * 利用規約・プライバシーポリシーの版の一覧の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PolicyVersionListDto {
  /** ログイン状態の管理サイトのアカウントの ID。 */
  accountId = 0;
  kind: PolicyKind = 'terms';
}

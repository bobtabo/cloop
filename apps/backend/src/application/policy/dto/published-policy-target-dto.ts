/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { PolicyKind } from '@cloop/shared';

/**
 * 適用中の利用規約・プライバシーポリシーの入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PublishedPolicyTargetDto {
  kind: PolicyKind = 'terms';
}

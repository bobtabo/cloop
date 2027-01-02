/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';
import type { DateString, PolicyKind } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';

/**
 * 適用中の利用規約・プライバシーポリシー（スマホアプリの利用者向け）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PublishedPolicyVo {
  readonly kind!: PolicyKind;
  readonly number!: number;
  readonly effectiveOn!: DateString;
  readonly body!: components['schemas']['RichText'];

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<PublishedPolicyVo, never>) {
    assign(this, fields);
  }
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { DateString } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { PolicyVersionFields } from '../entity/policy-version';

/**
 * 利用規約・プライバシーポリシーの版（policy_versions）の検索条件クラスです。
 * エンティティと同じ項目を持ち、指定した項目（null 以外）で絞ります。
 * 適用中の版を探す日（`effectiveBy`）と、行のロック（`forUpdate`）も持ちます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PolicyVersionCondition {
  readonly id: number | null = null;
  readonly kind: PolicyVersionFields['kind'] | null = null;
  readonly number: number | null = null;
  readonly summary: string | null = null;
  readonly body: PolicyVersionFields['body'] | null = null;
  readonly effectiveOn: DateString | null = null;
  readonly publishedStaffId: number | null = null;
  readonly publishedAt: Date | null = null;
  readonly createdStaffId: number | null = null;
  readonly updatedStaffId: number | null = null;
  readonly version: number | null = null;
  readonly createdAt: Date | null = null;
  readonly updatedAt: Date | null = null;
  /** この日までに適用を始めた（公開済みで、適用開始日がこの日以前の）ものだけ。 */
  readonly effectiveBy: DateString | null = null;
  /** 行をロックするか（版の番号を決めるとき）。 */
  readonly forUpdate: boolean = false;

  /**
   * コンストラクタです。
   *
   * @param fields - 指定する条件の値
   */
  constructor(fields: Partial<PolicyVersionFields & { effectiveBy: DateString; forUpdate: boolean }> = {}) {
    assign(this, fields);
  }
}

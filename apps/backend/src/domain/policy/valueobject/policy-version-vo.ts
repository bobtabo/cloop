/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';
import type { DateString, PolicyVersionStatus } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { PolicyVersion } from '../entity/policy-version';

/**
 * 管理サイトに出す利用規約・プライバシーポリシーの版の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PolicyVersionVo {
  readonly number!: number;
  readonly status!: PolicyVersionStatus;
  readonly effectiveOn!: DateString | null;
  readonly summary!: string;
  readonly body!: components['schemas']['RichText'];
  /** 最後に更新した管理サイトのアカウントの名前。 */
  readonly updatedBy!: string;
  readonly updatedAt!: Date;
  readonly version!: number;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<PolicyVersionVo, never>) {
    assign(this, fields);
  }

  /**
   * 版から、今日の状態で作ります。
   *
   * @param policyVersion - 版
   * @param today - 今日（日本時間）
   * @param currentNumber - 今日に適用中の版の番号（無ければ null）
   * @param updatedBy - 最後に更新した管理サイトのアカウントの名前
   * @returns 値オブジェクト
   */
  static of(
    policyVersion: PolicyVersion,
    today: DateString,
    currentNumber: number | null,
    updatedBy: string,
  ): PolicyVersionVo {
    return new PolicyVersionVo({
      ...policyVersion,
      status: policyVersion.statusOn(today, currentNumber),
      updatedBy,
    });
  }
}

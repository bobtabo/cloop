/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { PolicyVersionCondition } from '../condition/policy-version-condition';
import type { PolicyVersion } from '../entity/policy-version';

/**
 * 利用規約・プライバシーポリシーの版（policy_versions）の Repository インターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface PolicyVersionRepository {
  /**
   * 条件に合う版を、版の番号の大きい順に取得します（適用開始日は版の番号の順に並ぶ）。
   *
   * @param condition - 検索条件
   * @returns 版の一覧
   */
  findByCondition(condition: PolicyVersionCondition): Promise<PolicyVersion[]>;

  /**
   * 版を登録します。
   *
   * @param policyVersion - 登録する版
   * @returns ID の入った版
   */
  create(policyVersion: PolicyVersion): Promise<PolicyVersion>;

  /**
   * 版を更新します（楽観排他ロック）。
   *
   * @param policyVersion - 更新する版
   * @param version - 読んだときのバージョン
   * @throws ConflictError バージョンが違うとき（version_conflict）
   * @throws NotFoundError 版が無いとき
   */
  update(policyVersion: PolicyVersion, version: number): Promise<void>;
}

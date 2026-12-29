/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ManagementAccountStatus, ManagementRole } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { ManagementAccountFields } from '../entity/management-account';

/**
 * 管理サイトのアカウント（management_accounts）の検索条件クラスです。
 * エンティティと同じ項目を持ち、指定した項目（null 以外）で絞ります。
 * 一覧のページ（`limit`・`page`）も持ちます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ManagementAccountCondition {
  readonly id: number | null = null;
  readonly googleUserId: string | null = null;
  readonly email: string | null = null;
  readonly name: string | null = null;
  readonly avatarUrl: string | null = null;
  readonly role: ManagementRole | null = null;
  readonly status: ManagementAccountStatus | null = null;
  readonly lastLoginAt: Date | null = null;
  readonly createdAt: Date | null = null;
  readonly updatedAt: Date | null = null;
  /** 1 ページの件数（null はすべて）。 */
  readonly limit: number | null = null;
  /** ページ番号（1 から）。 */
  readonly page: number | null = null;
  /** 条件に合う行（と、その範囲）を、トランザクションの終わりまでロックするか。 */
  readonly forUpdate: boolean = false;

  /**
   * コンストラクタです。
   *
   * @param fields - 指定する条件の値
   */
  constructor(fields: Partial<ManagementAccountFields & { limit: number; page: number; forUpdate: boolean }> = {}) {
    assign(this, fields);
  }
}

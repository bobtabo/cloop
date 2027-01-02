/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { StaffStatus, StaffRole } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { StaffFields } from '../entity/staff';

/**
 * 管理サイトのアカウント（staffs）の検索条件クラスです。
 * エンティティと同じ項目を持ち、指定した項目（null 以外）で絞ります。
 * 一覧のページ（`limit`・`page`）も持ちます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffCondition {
  readonly id: number | null = null;
  readonly googleUserId: string | null = null;
  readonly email: string | null = null;
  readonly name: string | null = null;
  readonly avatarUrl: string | null = null;
  readonly role: StaffRole | null = null;
  readonly status: StaffStatus | null = null;
  readonly lastLoginAt: Date | null = null;
  readonly createdAt: Date | null = null;
  readonly updatedAt: Date | null = null;
  readonly reapplyAllowed: boolean | null = null;
  readonly deletedAt: Date | null = null;
  readonly approvalMessageChannel: string | null = null;
  readonly approvalMessageId: string | null = null;
  /** 複数の ID のどれか。 */
  readonly ids: readonly number[] | null = null;
  /** 論理削除したアカウントを除くか。 */
  readonly excludeDeleted: boolean = false;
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
  constructor(
    fields: Partial<
      StaffFields & {
        ids: readonly number[];
        excludeDeleted: boolean;
        limit: number;
        page: number;
        forUpdate: boolean;
      }
    > = {},
  ) {
    assign(this, fields);
  }
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { StaffStatus, StaffRole } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { Staff } from '../entity/staff';

/**
 * 管理サイトのアカウント（一覧・利用承認の結果）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffVo {
  readonly id!: number;
  readonly email!: string;
  readonly name!: string | null;
  readonly avatarUrl!: string | null;
  readonly role!: StaffRole;
  readonly status!: StaffStatus;
  /** 登録日時（利用申請の日時）。 */
  readonly createdAt!: Date;
  readonly lastLoginAt!: Date | null;
  /** 拒否したアカウントに、再申請を許可したか。 */
  readonly reapplyAllowed!: boolean;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<StaffVo, never>) {
    assign(this, fields);
  }

  /**
   * アカウントから作ります。
   *
   * @param account - アカウント
   * @returns 値オブジェクト
   */
  static of(account: Staff): StaffVo {
    return new StaffVo({ ...account, id: account.requiredId });
  }
}

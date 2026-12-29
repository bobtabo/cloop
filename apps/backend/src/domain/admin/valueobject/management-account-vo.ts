/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ManagementAccountStatus, ManagementRole } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { ManagementAccount } from '../entity/management-account';

/**
 * 管理サイトのアカウント（一覧・利用承認の結果）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ManagementAccountVo {
  readonly id!: number;
  readonly email!: string;
  readonly name!: string | null;
  readonly avatarUrl!: string | null;
  readonly role!: ManagementRole;
  readonly status!: ManagementAccountStatus;
  /** 登録日時（利用申請の日時）。 */
  readonly createdAt!: Date;
  readonly lastLoginAt!: Date | null;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<ManagementAccountVo, never>) {
    assign(this, fields);
  }

  /**
   * アカウントから作ります。
   *
   * @param account - アカウント
   * @returns 値オブジェクト
   */
  static of(account: ManagementAccount): ManagementAccountVo {
    return new ManagementAccountVo({ ...account, id: account.requiredId });
  }
}

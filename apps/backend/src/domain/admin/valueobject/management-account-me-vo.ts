/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ManagementAccountStatus, ManagementRole } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { ManagementAccount } from '../entity/management-account';

/**
 * ログイン中の管理サイトのアカウントの値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ManagementAccountMeVo {
  /** 画面に出す名前（無ければメールアドレス）。 */
  readonly name!: string;
  readonly avatarUrl!: string | null;
  readonly role!: ManagementRole;
  readonly status!: ManagementAccountStatus;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<ManagementAccountMeVo, never>) {
    assign(this, fields);
  }

  /**
   * アカウントから作ります。
   *
   * @param account - アカウント
   * @returns ログイン中のアカウント
   */
  static of(account: ManagementAccount): ManagementAccountMeVo {
    return new ManagementAccountMeVo({ ...account, name: account.displayName });
  }
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { StaffStatus, StaffRole } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';
import type { Staff } from '../entity/staff';

/**
 * ログイン中の管理サイトのアカウントの値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StaffMeVo {
  /** 画面に出す名前（無ければメールアドレス）。 */
  readonly name!: string;
  readonly avatarUrl!: string | null;
  readonly role!: StaffRole;
  readonly status!: StaffStatus;

  /**
   * コンストラクタです。
   *
   * @param fields - 項目の値
   */
  constructor(fields: Omit<StaffMeVo, never>) {
    assign(this, fields);
  }

  /**
   * アカウントから作ります。
   *
   * @param account - アカウント
   * @returns ログイン中のアカウント
   */
  static of(account: Staff): StaffMeVo {
    return new StaffMeVo({ ...account, name: account.displayName });
  }
}

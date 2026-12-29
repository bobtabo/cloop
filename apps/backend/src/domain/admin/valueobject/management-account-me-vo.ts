/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ManagementAccountStatus, ManagementRole } from '@cloop/shared';

import type { ManagementAccount } from '../entity/management-account';

/**
 * ログイン中の管理サイトのアカウントの値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ManagementAccountMeVo {
  /**
   * コンストラクタです。
   *
   * @param name - 画面に出す名前
   * @param avatarUrl - アバター画像の URL
   * @param role - 権限
   * @param status - 利用状態
   */
  constructor(
    readonly name: string,
    readonly avatarUrl: string | null,
    readonly role: ManagementRole,
    readonly status: ManagementAccountStatus,
  ) {}

  /**
   * アカウントから作ります。
   *
   * @param account - アカウント
   * @returns ログイン中のアカウント
   */
  static of(account: ManagementAccount): ManagementAccountMeVo {
    return new ManagementAccountMeVo(account.displayName, account.avatarUrl, account.role, account.status);
  }
}

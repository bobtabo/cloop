/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ManagementAccountStatus, ManagementRole } from '@cloop/shared';

import type { ManagementAccount } from '../entity/management-account';

/**
 * 管理サイトのアカウント（一覧・利用承認の結果）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ManagementAccountVo {
  /**
   * コンストラクタです。
   *
   * @param id - アカウントの ID
   * @param email - メールアドレス
   * @param name - 名前
   * @param avatarUrl - アバター画像の URL
   * @param role - 権限
   * @param status - 利用状態
   * @param createdAt - 登録日時（利用申請の日時）
   * @param lastLoginAt - 最終ログイン日時
   */
  constructor(
    readonly id: number,
    readonly email: string,
    readonly name: string | null,
    readonly avatarUrl: string | null,
    readonly role: ManagementRole,
    readonly status: ManagementAccountStatus,
    readonly createdAt: Date,
    readonly lastLoginAt: Date | null,
  ) {}

  /**
   * アカウントから作ります。
   *
   * @param account - アカウント
   * @returns 値オブジェクト
   */
  static of(account: ManagementAccount): ManagementAccountVo {
    return new ManagementAccountVo(
      account.requiredId,
      account.email,
      account.name,
      account.avatarUrl,
      account.role,
      account.status,
      account.createdAt,
      account.lastLoginAt,
    );
  }
}

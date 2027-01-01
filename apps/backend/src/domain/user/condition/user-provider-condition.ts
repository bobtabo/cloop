/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Provider } from '@cloop/shared';

import type { UserProviderFields } from '../entity/user-provider';
import { assign } from '../../../support/mappers/assign';

/**
 * 認証プロバイダーの連携（user_providers）の検索条件クラスです。
 * エンティティと同じ項目を持ち、指定した項目（null 以外）で絞ります。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserProviderCondition {
  readonly id: number | null = null;
  readonly userId: number | null = null;
  readonly provider: Provider | null = null;
  /** プロバイダーのユーザー識別子（アカウントはこれとプロバイダーの組で探す、メールアドレスでは探さない）。 */
  readonly providerUserId: string | null = null;
  readonly email: string | null = null;
  readonly avatarUrl: string | null = null;
  readonly lastLoginAt: Date | null = null;
  readonly createdAt: Date | null = null;
  readonly updatedAt: Date | null = null;

  /** 複数のユーザー ID のどれか（管理サイトの一覧で、まとめて読む）。 */
  readonly userIds: readonly number[] | null = null;

  /**
   * コンストラクタです。
   *
   * @param fields - 指定する条件の値
   */
  constructor(fields: Partial<UserProviderFields & { userIds: readonly number[] }> = {}) {
    assign(this, fields);
  }
}

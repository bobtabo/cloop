import type { Provider } from '@cloop/shared';

import type { UserProviderFields } from '../entity/user-provider';

/** 認証プロバイダーの連携（user_providers）の検索条件。エンティティと同じ項目を持ち、指定した項目（null 以外）で絞る。 */
export class UserProviderCondition {
  readonly id: number | null;
  readonly userId: number | null;
  readonly provider: Provider | null;
  /** プロバイダーのユーザー識別子（アカウントはこれとプロバイダーの組で探す。メールアドレスでは探さない）。 */
  readonly providerUserId: string | null;
  readonly email: string | null;
  readonly avatarUrl: string | null;
  readonly lastLoginAt: Date | null;
  readonly createdAt: Date | null;
  readonly updatedAt: Date | null;

  constructor(fields: Partial<UserProviderFields> = {}) {
    this.id = fields.id ?? null;
    this.userId = fields.userId ?? null;
    this.provider = fields.provider ?? null;
    this.providerUserId = fields.providerUserId ?? null;
    this.email = fields.email ?? null;
    this.avatarUrl = fields.avatarUrl ?? null;
    this.lastLoginAt = fields.lastLoginAt ?? null;
    this.createdAt = fields.createdAt ?? null;
    this.updatedAt = fields.updatedAt ?? null;
  }
}

import type { Provider } from '@cloop/shared';

import type { UserProviderFields } from '../entity/user-provider';
import { assign } from '../../../support/mappers/assign';

/** 認証プロバイダーの連携（user_providers）の検索条件。エンティティと同じ項目を持ち、指定した項目（null 以外）で絞る。 */
export class UserProviderCondition {
  readonly id: number | null = null;
  readonly userId: number | null = null;
  readonly provider: Provider | null = null;
  /** プロバイダーのユーザー識別子（アカウントはこれとプロバイダーの組で探す。メールアドレスでは探さない）。 */
  readonly providerUserId: string | null = null;
  readonly email: string | null = null;
  readonly avatarUrl: string | null = null;
  readonly lastLoginAt: Date | null = null;
  readonly createdAt: Date | null = null;
  readonly updatedAt: Date | null = null;

  constructor(fields: Partial<UserProviderFields> = {}) {
    assign(this, fields);
  }
}

import type { Provider } from '@cloop/shared';

import type { SocialIdentity } from '../valueobject/social-identity';
import { assign } from '../../../support/mappers/assign';

/** 認証プロバイダーの連携の列（user_providers）。 */
export type UserProviderFields = {
  /** 未登録は null。 */
  id: number | null;
  userId: number;
  provider: Provider;
  providerUserId: string;
  email: string | null;
  avatarUrl: string | null;
  lastLoginAt: Date | null;
  /** 連携日時。 */
  createdAt: Date;
  updatedAt: Date;
};

/** 認証プロバイダーの連携（user_providers の 1 行）。 */
export class UserProvider {
  id!: number | null;
  userId!: number;
  provider!: Provider;
  providerUserId!: string;
  email!: string | null;
  avatarUrl!: string | null;
  lastLoginAt!: Date | null;
  createdAt!: Date;
  updatedAt!: Date;

  constructor(fields: UserProviderFields) {
    assign(this, fields);
  }

  /** 新しい連携（未登録）。ログインで作るときは最終ログイン日時も入れる。 */
  static create(userId: number, identity: SocialIdentity, now: Date, options: { login: boolean }): UserProvider {
    return new UserProvider({
      id: null,
      userId,
      provider: identity.provider,
      providerUserId: identity.providerUserId,
      email: identity.email,
      avatarUrl: identity.avatarUrl,
      lastLoginAt: options.login ? now : null,
      createdAt: now,
      updatedAt: now,
    });
  }

  /** ログイン：プロバイダーから取得したメールアドレス・アバター URL と、最終ログイン日時を上書きする。 */
  recordLogin(identity: SocialIdentity, now: Date): void {
    this.email = identity.email;
    this.avatarUrl = identity.avatarUrl;
    this.lastLoginAt = now;
    this.updatedAt = now;
  }

  /** 登録済みの ID（未登録で呼んだら誤り）。 */
  get requiredId(): number {
    if (this.id === null) throw new Error('未登録の連携です');
    return this.id;
  }
}

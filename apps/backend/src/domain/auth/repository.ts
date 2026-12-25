import type { Provider } from '@cloop/shared';

import type { SocialIdentity } from './index';

/** 同じプロバイダーのアカウントが、同時に初回登録された（一意の制約の違反。#27）。 */
export class AccountAlreadyExistsError extends Error {
  constructor(options?: { cause?: unknown }) {
    super('account_already_exists', options);
    this.name = 'AccountAlreadyExistsError';
  }
}

/** アカウント（users・user_providers・user_settings。#20・#27）。 */
export interface AccountRepository {
  /** プロバイダーとユーザー識別子の組で、ユーザー ID を探す（メールアドレスでは探さない）。 */
  findUserIdByProvider(provider: Provider, providerUserId: string): Promise<number | null>;
  /**
   * 新しいアカウントを登録する（ユーザー・連携・利用設定の初期値）。トランザクションの中で呼ぶ。
   * 同じプロバイダーのアカウントがすでにあれば AccountAlreadyExistsError。
   */
  register(identity: SocialIdentity, now: Date): Promise<number>;
  /** 再ログイン：連携のメールアドレス・アバター URL・最終ログイン日時を上書きする。 */
  recordLogin(userId: number, identity: SocialIdentity, now: Date): Promise<void>;
  /** 連携のアバター URL（連携が無ければ undefined。連携はあるがアバターが無ければ null）。 */
  findAvatarUrl(userId: number, provider: Provider): Promise<string | null | undefined>;
}

/** リフレッシュトークン（値はハッシュだけを持つ。#28）。 */
export type RefreshTokenRecord = {
  id: number;
  userId: number;
  familyId: string;
  provider: Provider;
  expiresAt: Date;
  usedAt: Date | null;
  revokedAt: Date | null;
};

export interface RefreshTokenRepository {
  create(record: {
    userId: number;
    familyId: string;
    tokenHash: string;
    provider: Provider;
    expiresAt: Date;
  }): Promise<void>;
  findByHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
  /**
   * 系列の行をロックし（トランザクションの中で呼ぶ）、無効にされていなければ true。
   * 置き換えと系列の無効化（ログアウト・再使用の検知）を順に並べ、無効にした後に新しいトークンを作らないため。
   */
  lockFamily(userId: number, familyId: string): Promise<boolean>;
  /** 未使用なら使用済みにする。ほかのリクエストが先に使用済みにしていたら false。 */
  markUsed(id: number, now: Date): Promise<boolean>;
  /** 系列のトークンをすべて無効にする（ログアウト・再使用の検知）。 */
  revokeFamily(userId: number, familyId: string, now: Date): Promise<void>;
  /** 最後にログイン・リフレッシュした、有効な系列のプロバイダー（無ければ null）。 */
  findLatestActiveProvider(userId: number, now: Date): Promise<Provider | null>;
}

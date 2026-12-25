import type { Provider } from '@cloop/shared';

import type { ProviderLinkRecord, UnlinkResult } from '../account';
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
  /** ユーザーがいるか（退会済みの JWT・退会後の後片付けの確認）。 */
  exists(userId: number): Promise<boolean>;
  /** 連携しているプロバイダー（連携した順）。 */
  listProviders(userId: number): Promise<ProviderLinkRecord[]>;
  /**
   * プロバイダーを追加する（#27）。同じプロバイダーのアカウント・同じ種類のプロバイダーがすでにあれば
   * AccountAlreadyExistsError（一意の制約の違反）。
   */
  link(userId: number, identity: SocialIdentity, now: Date): Promise<void>;
  /**
   * プロバイダーを解除する（#27）。トランザクションの中で呼ぶ。
   * ユーザーの行をロックしてから件数を確かめる（2 つを同時に解除して 0 件になるのを防ぐ）。
   */
  unlink(userId: number, provider: Provider): Promise<UnlinkResult>;
  /** ユーザーを物理削除する（関連データは ON DELETE CASCADE で消える。#20・#30）。 */
  delete(userId: number): Promise<void>;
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

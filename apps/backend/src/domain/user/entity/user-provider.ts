/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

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

/**
 * 認証プロバイダーの連携（user_providers の 1 行）のエンティティクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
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

  /**
   * コンストラクタです。
   *
   * @param fields - 列の値
   */
  constructor(fields: UserProviderFields) {
    assign(this, fields);
  }

  /**
   * 新しい連携（未登録）を作ります。
   * ログインで作るときは、最終ログイン日時も入れます。
   *
   * @param userId - ユーザー ID
   * @param identity - ソーシャルログインの本人の情報
   * @param now - 現在の日時
   * @param options - ログインで作るか
   * @returns 未登録の連携
   */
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

  /**
   * ログインを記録します。
   * プロバイダーから取得したメールアドレス・アバター URL と、最終ログイン日時を上書きします。
   *
   * @param identity - ソーシャルログインの本人の情報
   * @param now - 現在の日時
   */
  recordLogin(identity: SocialIdentity, now: Date): void {
    this.email = identity.email;
    this.avatarUrl = identity.avatarUrl;
    this.lastLoginAt = now;
    this.updatedAt = now;
  }

  /**
   * 登録済みの ID を返します。
   *
   * @returns 連携の ID
   * @throws Error 未登録のとき（呼び出しの誤り）
   */
  get requiredId(): number {
    if (this.id === null) throw new Error('未登録の連携です');
    return this.id;
  }
}

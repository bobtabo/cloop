/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createHash } from 'node:crypto';

import { Provider } from '@cloop/shared';

import type { Cache } from '../../support/cache/cache';
import type { UserCacheCleaner } from '../../support/cache/user-cache-cleaner';
import { UnauthenticatedError } from '../../errors/unauthenticated-error';
import { userKey } from '../../infrastructure/storage/valkey/keys';
import { LoginSession } from './login-session';

/** ログイン状態の保持期間（秒。使うたびに延ばす）。 */
export const LOGIN_SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

/** 保持期間を延ばす間隔（ミリ秒。キャッシュを毎回書き換えないよう、前に延ばしてから 1 日たったら）。 */
const EXTEND_INTERVAL_MS = 24 * 60 * 60 * 1000;

type StoredSession = { provider: Provider; extendedAt: string };

/**
 * ログイン状態の置き場所（キャッシュ。消えてもログインし直せば戻るため）のクラスです。
 *
 * キーは「session:ユーザー ID:JWT のハッシュ」です。JWT はハッシュにしてキーにだけ使い、値には持ちません。
 * 退会したら、そのユーザーのログイン状態をすべて消します（endAll。失敗しても、後片付けの deleteUserKeys で消えます）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class LoginSessionStore {
  /**
   * コンストラクタです。
   *
   * @param cache - キャッシュ
   * @param now - 現在の日時
   */
  constructor(
    private readonly cache: Cache & UserCacheCleaner,
    private readonly now: () => Date,
  ) {}

  /**
   * ログイン状態のキーを作ります。
   *
   * @param userId - ユーザー ID
   * @param token - トークン
   * @returns キャッシュのキー
   */
  private static key(userId: number, token: string): string {
    return userKey('session', userId, createHash('sha256').update(token).digest('hex'));
  }

  /**
   * ログイン状態を保存します（同じ JWT で続けてログインしたら、上書きします）。
   *
   * @param session - ログイン状態
   */
  async start(session: LoginSession): Promise<void> {
    const value: StoredSession = { provider: session.provider, extendedAt: this.now().toISOString() };
    await this.cache.set(LoginSessionStore.key(session.userId, session.token), value, LOGIN_SESSION_TTL_SECONDS);
  }

  /**
   * ユーザー ID と JWT の組のログイン状態を探します。
   *
   * 前に延ばしてから 1 日たっていたら保持期間を延ばし、extended を true にします。
   *
   * @param userId - ユーザー ID
   * @param token - トークン
   * @returns ログイン状態と、保持期間を延ばしたか
   * @throws UnauthenticatedError 無い（ログアウト・退会・期限切れ）とき
   */
  async find(userId: number, token: string): Promise<{ session: LoginSession; extended: boolean }> {
    const key = LoginSessionStore.key(userId, token);
    const stored = await this.cache.get<StoredSession>(key);
    if (stored === null || !Provider.is(stored.provider)) throw new UnauthenticatedError('session_not_found');

    const now = this.now();
    const extended = now.getTime() - new Date(stored.extendedAt).getTime() >= EXTEND_INTERVAL_MS;
    if (extended) {
      const value: StoredSession = { provider: stored.provider, extendedAt: now.toISOString() };
      // 読んだ後にログアウトされていたら、作り直さない
      if (!(await this.cache.replace(key, value, LOGIN_SESSION_TTL_SECONDS))) {
        throw new UnauthenticatedError('session_not_found');
      }
    }
    return { session: new LoginSession(userId, token, stored.provider), extended };
  }

  /**
   * ログイン状態を消します（無くても成功とします）。
   *
   * @param session - ログイン状態
   */
  async end(session: LoginSession): Promise<void> {
    await this.cache.delete(LoginSessionStore.key(session.userId, session.token));
  }

  /**
   * ユーザーのログイン状態を、すべての端末の分を消します（退会）。
   *
   * @param userId - ユーザー ID
   */
  async endAll(userId: number): Promise<void> {
    await this.cache.deleteUserKeys(userId, ['session']);
  }
}

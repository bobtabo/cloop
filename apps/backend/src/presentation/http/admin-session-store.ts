/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createHash, randomBytes } from 'node:crypto';

import { UnauthenticatedError } from '../../errors/unauthenticated-error';
import type { Cache } from '../../support/cache/cache';
import { AdminSession } from './admin-session';

/** 管理者のログイン状態の保持期間（秒、使うたびに延ばす）。 */
export const ADMIN_SESSION_TTL_SECONDS = 12 * 60 * 60;

/** 保持期間を延ばす間隔（ミリ秒、キャッシュを毎回書き換えないよう、前に延ばしてから 1 時間たったら）。 */
const EXTEND_INTERVAL_MS = 60 * 60 * 1000;

type StoredSession = { extendedAt: string };

/**
 * 管理者のログイン状態の置き場所（キャッシュ）のクラスです。
 * キーは「management-session:アカウント ID:トークンのハッシュ」で、利用者のログイン状態とは分けます。
 * 以前の管理者（admins）のログイン状態のキー（admin-session）は、ID が別のアカウントを指すため使いません。
 * トークンはバックエンドが作るランダムな値で、ハッシュにしてキーにだけ使い、値には持ちません。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminSessionStore {
  /**
   * コンストラクタです。
   *
   * @param cache - キャッシュ
   * @param now - 現在の日時
   */
  constructor(
    private readonly cache: Cache,
    private readonly now: () => Date,
  ) {}

  /**
   * キャッシュのキーを返します。
   *
   * @param adminId - 管理者 ID
   * @param token - セッションのトークン
   * @returns キャッシュのキー
   */
  private static key(adminId: number, token: string): string {
    return ['management-session', adminId, createHash('sha256').update(token).digest('hex')].join(':');
  }

  /**
   * 新しいログイン状態を作って保存します。
   *
   * @param adminId - 管理者 ID
   * @returns 作ったログイン状態
   */
  async start(adminId: number): Promise<AdminSession> {
    const session = new AdminSession(adminId, randomBytes(32).toString('base64url'));
    const value: StoredSession = { extendedAt: this.now().toISOString() };
    await this.cache.set(AdminSessionStore.key(adminId, session.token), value, ADMIN_SESSION_TTL_SECONDS);
    return session;
  }

  /**
   * ログイン状態を探し、前に延ばしてから時間がたっていれば、保持期間を延ばします。
   *
   * @param adminId - 管理者 ID
   * @param token - セッションのトークン
   * @returns ログイン状態と、保持期間を延ばしたか
   * @throws UnauthenticatedError ログイン状態が無いとき
   */
  async find(adminId: number, token: string): Promise<{ session: AdminSession; extended: boolean }> {
    const key = AdminSessionStore.key(adminId, token);
    const stored = await this.cache.get<StoredSession>(key);
    if (stored === null) throw new UnauthenticatedError('admin_session_not_found');

    const now = this.now();
    const extended = now.getTime() - new Date(stored.extendedAt).getTime() >= EXTEND_INTERVAL_MS;
    // 読んだ後にログアウトされていたら、作り直さない
    if (extended && !(await this.cache.replace(key, { extendedAt: now.toISOString() }, ADMIN_SESSION_TTL_SECONDS))) {
      throw new UnauthenticatedError('admin_session_not_found');
    }
    return { session: new AdminSession(adminId, token), extended };
  }

  /**
   * ログイン状態を削除します。
   *
   * @param session - 削除するログイン状態
   */
  async end(session: AdminSession): Promise<void> {
    await this.cache.delete(AdminSessionStore.key(session.adminId, session.token));
  }
}

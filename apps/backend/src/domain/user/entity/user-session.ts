import { createHash } from 'node:crypto';

import type { Provider } from '@cloop/shared';

/** ログイン状態の有効期限（日）。使うたびに延ばし、この日数使わなければログインし直す。 */
export const USER_SESSION_TTL_DAYS = 30;

/** 有効期限を延ばす間隔（秒）。リクエストのたびに DB を更新しないよう、前に延ばしてから 1 日たったら延ばす。 */
const EXTEND_INTERVAL_SECONDS = 24 * 60 * 60;

const DAY_MS = 24 * 60 * 60 * 1000;

/** ログイン状態の列（user_sessions）。 */
export type UserSessionFields = {
  /** 未登録は null。 */
  id: number | null;
  userId: number;
  /** JWT のハッシュ（SHA-256 の 16 進数）。 */
  tokenHash: string;
  /** ログインに使ったプロバイダー。 */
  provider: Provider;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * ログイン状態（user_sessions の 1 行）。ログインのときに認可サーバーが発行した JWT を、ハッシュで持つ。
 * JWT の有効期限は使わず、ログアウト・退会・この有効期限までログインを続ける。
 */
export class UserSession {
  id: number | null;
  userId: number;
  tokenHash: string;
  provider: Provider;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;

  constructor(fields: UserSessionFields) {
    this.id = fields.id;
    this.userId = fields.userId;
    this.tokenHash = fields.tokenHash;
    this.provider = fields.provider;
    this.expiresAt = fields.expiresAt;
    this.createdAt = fields.createdAt;
    this.updatedAt = fields.updatedAt;
  }

  /** JWT のハッシュ（DB には JWT そのものを保存しない）。 */
  static hashToken(token: string): string {
    return createHash('sha256').update(token, 'utf8').digest('hex');
  }

  /** 新しいログイン状態（未登録）。 */
  static create(userId: number, token: string, provider: Provider, now: Date): UserSession {
    return new UserSession({
      id: null,
      userId,
      tokenHash: UserSession.hashToken(token),
      provider,
      expiresAt: UserSession.expiresAtFrom(now),
      createdAt: now,
      updatedAt: now,
    });
  }

  private static expiresAtFrom(now: Date): Date {
    return new Date(now.getTime() + USER_SESSION_TTL_DAYS * DAY_MS);
  }

  isExpired(now: Date): boolean {
    return this.expiresAt.getTime() <= now.getTime();
  }

  /** 前に延ばしてから一定の時間がたっていれば、有効期限を延ばす。延ばしたら true。 */
  extend(now: Date): boolean {
    const next = UserSession.expiresAtFrom(now);
    if (next.getTime() - this.expiresAt.getTime() < EXTEND_INTERVAL_SECONDS * 1000) return false;
    this.expiresAt = next;
    this.updatedAt = now;
    return true;
  }
}

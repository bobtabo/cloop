import type { UserSession } from '../entity/user-session';

/** ログイン状態（user_sessions）。 */
export interface UserSessionRepository {
  findByTokenHash(tokenHash: string): Promise<UserSession | null>;
  /**
   * 登録する。同じ JWT のログイン状態がすでにあれば、上書きする
   * （認可サーバーは同じ会員に一定時間は同じ JWT を返すため、続けてログインすると同じ JWT になる）。
   */
  save(session: UserSession): Promise<void>;
  /** 有効期限を更新する。 */
  update(session: UserSession): Promise<void>;
  deleteByTokenHash(tokenHash: string): Promise<void>;
}

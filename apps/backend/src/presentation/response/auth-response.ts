import type { UserMeVo } from '../../domain/user/valueobject/user-me-vo';
import { toSnakeCase } from '../../support/mappers/case';
import type { LoginSession } from '../http/login-session';

/** 認証の API の応答。 */
export class AuthResponse {
  /** ログイン（スマホアプリだけ、本文で JWT とユーザー ID を返す。Web アプリはクッキー）。 */
  static login(session: LoginSession | null, isNewUser: boolean) {
    return session === null
      ? { is_new_user: isNewUser }
      : { access_token: session.token, user_id: session.userId, is_new_user: isNewUser };
  }

  static me(vo: UserMeVo) {
    return toSnakeCase(vo);
  }
}

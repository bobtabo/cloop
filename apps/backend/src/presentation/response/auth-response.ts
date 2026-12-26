import type { UserMeVo } from '../../domain/user/valueobject/user-me-vo';

/** 認証の API の応答。 */
export class AuthResponse {
  /** ログイン（スマホアプリだけ、本文で JWT を返す。Web アプリはクッキー）。 */
  static login(accessToken: string | null, isNewUser: boolean) {
    return accessToken === null ? { is_new_user: isNewUser } : { access_token: accessToken, is_new_user: isNewUser };
  }

  static me(vo: UserMeVo) {
    return { login_provider: vo.loginProvider, avatar_url: vo.avatarUrl };
  }
}

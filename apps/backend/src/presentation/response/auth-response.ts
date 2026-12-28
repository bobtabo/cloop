/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserMeVo } from '../../domain/user/valueobject/user-me-vo';
import { toSnakeCase } from '../../support/mappers/case';
import type { LoginSession } from '../http/login-session';

/**
 * 認証の API の応答の Response クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AuthResponse {
  /**
   * ログインの応答を作ります（スマホアプリだけ、本文で JWT とユーザー ID を返します、Web アプリはクッキー）。
   *
   * @param session - スマホアプリのログイン状態（Web アプリは null）
   * @param isNewUser - 新規登録したユーザーか
   * @returns ログインの応答の本文
   */
  static login(session: LoginSession | null, isNewUser: boolean) {
    return session === null
      ? { is_new_user: isNewUser }
      : { access_token: session.token, user_id: session.userId, is_new_user: isNewUser };
  }

  /**
   * ログイン中のユーザーの応答を作ります。
   *
   * @param vo - 値オブジェクト
   * @returns ログイン中のユーザーの応答の本文
   */
  static me(vo: UserMeVo) {
    return toSnakeCase(vo);
  }
}

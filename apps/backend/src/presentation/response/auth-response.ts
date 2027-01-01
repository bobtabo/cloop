/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { LoginVo } from '../../domain/user/valueobject/login-vo';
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
   * @param login - ログインの結果
   * @returns ログインの応答の本文
   */
  static login(session: LoginSession | null, login: LoginVo) {
    const result = { is_new_user: login.isNewUser, status: login.status };
    return session === null ? result : { access_token: session.token, user_id: session.userId, ...result };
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

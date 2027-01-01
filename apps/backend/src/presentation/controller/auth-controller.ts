/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import type { JobQueue } from '../../domain/job/gateway/job-queue';
import type { AuthorizationServer } from '../../domain/user/gateway/authorization-server';
import type { SocialAuthVerifier } from '../../domain/user/gateway/social-auth-verifier';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import { UserDeleteDto } from '../../application/user/dto/user-delete-dto';
import { UserExistDto } from '../../application/user/dto/user-exist-dto';
import { UserLoginDto } from '../../application/user/dto/user-login-dto';
import { UserMeDto } from '../../application/user/dto/user-me-dto';
import { UserDelete } from '../../application/user/user-delete';
import { UserExist } from '../../application/user/user-exist';
import { UserLogin } from '../../application/user/user-login';
import { UserMe } from '../../application/user/user-me';
import { UserService, type UserServiceDeps } from '../../application/user/user-service';
import { ExternalServiceError } from '../../errors/external-service-error';
import { serializeError } from '../../support/logging/serialize-error';
import type { AppEnv, BodyOf } from '../http/env';
import { LoginSession } from '../http/login-session';
import type { LoginSessionStore } from '../http/login-session-store';
import { clearSessionCookie, hasSessionCookie, setSessionCookie } from '../http/session-cookie';
import { requireLoginSession, requireUserId } from '../middleware/authenticate';
import { AuthResponse } from '../response/auth-response';
import { toSocialAuthorization } from './social-authorization-request';

export type AuthControllerDeps = Omit<UserServiceDeps, 'logger'> & {
  transactions: TransactionRunner;
  /** ソーシャルログイン（Google・LINE・Amazon）の認証結果の検証。 */
  verifier: SocialAuthVerifier;
  /** 認可サーバー（ログインのときだけ呼ぶ）。 */
  authorizationServer: AuthorizationServer;
  jobQueue: Pick<JobQueue, 'sendAccountCleanup'>;
  /** ログイン状態の置き場所。 */
  sessions: LoginSessionStore;
};

/**
 * 認証の API の Controller クラスです。
 * 外部の API（ソーシャルログイン・認可サーバー）はここで呼び、結果を DTO にしてユースケースに渡します。
 * - Web アプリには JWT とユーザー ID を HttpOnly のクッキーで返し、本文には含めません
 * - スマホアプリには本文で返します
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AuthController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存する部品
   */
  constructor(private readonly deps: AuthControllerDeps) {}

  /**
   * リクエストのロガーを使う Service を作ります。
   *
   * @param c - リクエストのコンテキスト
   * @returns ユーザーの Service
   */
  private service(c: Context<AppEnv>): UserService {
    return new UserService({ ...this.deps, logger: c.get('logger') });
  }

  /**
   * ユーザー登録・ログインをします。
   * ソーシャルログインの結果でユーザーを特定（または登録）し、認可サーバーで JWT を発行・検証して、ユーザー ID と組でログイン状態として保存します。
   *
   * @param c - リクエストのコンテキスト
   * @returns ログインの応答
   */
  async login(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'login'>;
    const identity = await this.deps.verifier.verify(toSocialAuthorization(body));
    const login = await new UserLogin(this.service(c), this.deps.transactions).execute(new UserLoginDto(identity));

    const token = await this.deps.authorizationServer.issue(login.userId);
    const { memberId } = await this.deps.authorizationServer.verify(token);
    if (memberId !== String(login.userId)) {
      c.get('logger').error('auth_server_member_mismatch', { user_id: login.userId });
      throw new ExternalServiceError('auth_server', { message: 'member_mismatch' });
    }
    const session = new LoginSession(login.userId, token, identity.provider);
    await this.deps.sessions.start(session);
    // 認可サーバーを待つ間に、ほかの端末で退会していたら、作ったログイン状態を消す
    // （退会は DB を消してからログイン状態を消すため、保存の後に確かめれば残らない）
    try {
      await new UserExist(this.service(c)).execute(new UserExistDto(login.userId));
    } catch (error) {
      await this.deps.sessions.end(session);
      throw error;
    }
    c.get('logger').info('login', {
      user_id: login.userId,
      provider: identity.provider,
      is_new_user: login.isNewUser,
      status: login.status,
    });

    if (body.platform === 'web') {
      setSessionCookie(c, session);
      return c.json(AuthResponse.login(null, login));
    }
    return c.json(AuthResponse.login(session, login));
  }

  /**
   * ログアウトします。
   * そのログイン状態を消します（Web アプリはクッキーも消します）。
   *
   * @param c - リクエストのコンテキスト
   * @returns 成功の応答
   */
  async logout(c: Context<AppEnv>) {
    await this.deps.sessions.end(requireLoginSession(c));
    if (hasSessionCookie(c)) clearSessionCookie(c);
    return c.json({ message: 'SUCCESS' });
  }

  /**
   * ログイン中のユーザーを返します。
   *
   * @param c - リクエストのコンテキスト
   * @returns ログイン中のユーザーの応答
   */
  async me(c: Context<AppEnv>) {
    const session = requireLoginSession(c);
    const vo = await new UserMe(this.service(c)).execute(new UserMeDto(session.userId, session.provider));
    return c.json(AuthResponse.me(vo));
  }

  /**
   * 退会します。
   * ソーシャルログインで再認証してから消します。
   * 消したら、すべての端末のログイン状態をその場で消します（消せなくても退会は済んでいるため成功とし、後片付けで消えます）。
   *
   * @param c - リクエストのコンテキスト
   * @returns 成功の応答
   */
  async delete(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'deleteMe'>;
    const userId = requireUserId(c);
    const identity = await this.deps.verifier.verify(toSocialAuthorization(body));
    await new UserDelete(this.service(c), this.deps.jobQueue).execute(
      new UserDeleteDto(userId, identity, c.get('requestId')),
    );
    try {
      await this.deps.sessions.endAll(userId);
    } catch (error) {
      c.get('logger').error('login_sessions_not_ended', { user_id: userId, error: serializeError(error) });
    }
    if (hasSessionCookie(c)) clearSessionCookie(c);
    return c.json({ message: 'SUCCESS' });
  }
}

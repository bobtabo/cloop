import type { Context } from 'hono';

import type { AccountCleanupQueue } from '../../domain/account/gateway/account-cleanup-queue';
import type { AuthorizationServer } from '../../domain/user/gateway/authorization-server';
import type { SocialAuthVerifier } from '../../domain/user/gateway/social-auth-verifier';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import { UserDeleteDto } from '../../application/usecase/user/dto/user-delete-dto';
import { UserExistDto } from '../../application/usecase/user/dto/user-exist-dto';
import { UserLoginDto } from '../../application/usecase/user/dto/user-login-dto';
import { UserMeDto } from '../../application/usecase/user/dto/user-me-dto';
import { UserDelete } from '../../application/usecase/user/user-delete';
import { UserExist } from '../../application/usecase/user/user-exist';
import { UserLogin } from '../../application/usecase/user/user-login';
import { UserMe } from '../../application/usecase/user/user-me';
import { UserService, type UserServiceDeps } from '../../application/usecase/user/user-service';
import { ExternalServiceError } from '../../domain/error';
import { serializeError } from '../../infrastructure/logging/logger';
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
  cleanupQueue: AccountCleanupQueue;
  /** ログイン状態の置き場所。 */
  sessions: LoginSessionStore;
};

/**
 * 認証の API。外部の API（ソーシャルログイン・認可サーバー）はここで呼び、結果を DTO にしてユースケースに渡す。
 * - Web アプリには JWT とユーザー ID を HttpOnly のクッキーで返し、本文には含めない
 * - スマホアプリには本文で返す
 */
export class AuthController {
  constructor(private readonly deps: AuthControllerDeps) {}

  /** リクエストのロガーを使う Service。 */
  private service(c: Context<AppEnv>): UserService {
    return new UserService({ ...this.deps, logger: c.get('logger') });
  }

  /**
   * ユーザー登録・ログイン。ソーシャルログインの結果でユーザーを特定（または登録）し、
   * 認可サーバーで JWT を発行・検証して、ユーザー ID と組でログイン状態として保存する。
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
    c.get('logger').info('login', { user_id: login.userId, provider: identity.provider, is_new_user: login.isNewUser });

    if (body.platform === 'web') {
      setSessionCookie(c, session);
      return c.json(AuthResponse.login(null, login.isNewUser));
    }
    return c.json(AuthResponse.login(session, login.isNewUser));
  }

  /** ログアウト。そのログイン状態を消す（Web アプリはクッキーも消す）。 */
  async logout(c: Context<AppEnv>) {
    await this.deps.sessions.end(requireLoginSession(c));
    if (hasSessionCookie(c)) clearSessionCookie(c);
    return c.json({ message: 'SUCCESS' });
  }

  async me(c: Context<AppEnv>) {
    const session = requireLoginSession(c);
    const vo = await new UserMe(this.service(c)).execute(new UserMeDto(session.userId, session.provider));
    return c.json(AuthResponse.me(vo));
  }

  /**
   * 退会。ソーシャルログインで再認証してから消す。消したら、すべての端末のログイン状態をその場で消す
   * （消せなくても退会は済んでいるため成功とし、後片付けで消える）。
   */
  async delete(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'deleteMe'>;
    const userId = requireUserId(c);
    const identity = await this.deps.verifier.verify(toSocialAuthorization(body));
    await new UserDelete(this.service(c), this.deps.cleanupQueue).execute(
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

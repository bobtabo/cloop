import type { Context } from 'hono';

import type { AccountCleanupQueue } from '../../application/port/account-cleanup';
import type { AuthorizationServer, SocialAuthVerifier } from '../../application/port/auth';
import type { TransactionRunner } from '../../application/port/transaction';
import { AuthDelete } from '../../application/usecase/auth/auth-delete';
import { AuthIdentify } from '../../application/usecase/auth/auth-identify';
import { AuthLogin } from '../../application/usecase/auth/auth-login';
import { AuthLogout } from '../../application/usecase/auth/auth-logout';
import { AuthMe } from '../../application/usecase/auth/auth-me';
import { AuthService, type AuthServiceDeps } from '../../application/usecase/auth/auth-service';
import { AuthDeleteDto } from '../../application/usecase/auth/dto/auth-delete-dto';
import { AuthIdentifyDto } from '../../application/usecase/auth/dto/auth-identify-dto';
import { AuthLoginDto } from '../../application/usecase/auth/dto/auth-login-dto';
import { AuthLogoutDto } from '../../application/usecase/auth/dto/auth-logout-dto';
import { AuthMeDto } from '../../application/usecase/auth/dto/auth-me-dto';
import { ExternalServiceError } from '../../domain/error';
import type { AppEnv, BodyOf } from '../http/env';
import { clearSessionCookie, getSessionCookie, setSessionCookie } from '../http/session-cookie';
import { requireSessionToken, requireUserId } from '../middleware/authenticate';
import { AuthResponse } from '../response/auth-response';
import { toSocialAuthorization } from './social-authorization-request';

export type AuthControllerDeps = Omit<AuthServiceDeps, 'logger'> & {
  transactions: TransactionRunner;
  /** ソーシャルログイン（Google・LINE・Amazon）の認証結果の検証。 */
  verifier: SocialAuthVerifier;
  /** 認可サーバー（ログインのときだけ呼ぶ）。 */
  authorizationServer: AuthorizationServer;
  cleanupQueue: AccountCleanupQueue;
};

/**
 * 認証の API。外部の API（ソーシャルログイン・認可サーバー）はここで呼び、結果を DTO にしてユースケースに渡す。
 * - Web アプリには JWT を HttpOnly のクッキーで返し、本文には含めない
 * - スマホアプリには本文で返す
 */
export class AuthController {
  constructor(private readonly deps: AuthControllerDeps) {}

  /** リクエストのロガーを使う Service。 */
  private service(c: Context<AppEnv>): AuthService {
    return new AuthService({ ...this.deps, logger: c.get('logger') });
  }

  /**
   * ユーザー登録・ログイン。ソーシャルログインの結果でユーザーを特定（または登録）し、
   * 認可サーバーで JWT を発行・検証して、ログイン状態として保存する。
   */
  async login(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'login'>;
    const identity = await this.deps.verifier.verify(toSocialAuthorization(body));
    const service = this.service(c);
    const login = await new AuthIdentify(service, this.deps.transactions).execute(new AuthIdentifyDto(identity));

    const token = await this.deps.authorizationServer.issue(login.userId);
    const { memberId } = await this.deps.authorizationServer.verify(token);
    if (memberId !== String(login.userId)) {
      c.get('logger').error('auth_server_member_mismatch', { user_id: login.userId });
      throw new ExternalServiceError('auth_server', { message: 'member_mismatch' });
    }
    await new AuthLogin(service).execute(new AuthLoginDto(login.userId, token, identity.provider, login.isNewUser));

    if (body.platform === 'web') {
      setSessionCookie(c, token);
      return c.json(AuthResponse.login(null, login.isNewUser));
    }
    return c.json(AuthResponse.login(token, login.isNewUser));
  }

  /** ログアウト。そのログイン状態を消す（Web アプリはクッキーも消す）。 */
  async logout(c: Context<AppEnv>) {
    await new AuthLogout(this.service(c)).execute(new AuthLogoutDto(requireSessionToken(c)));
    if (getSessionCookie(c)) clearSessionCookie(c);
    return c.json({ message: 'SUCCESS' });
  }

  async me(c: Context<AppEnv>) {
    const vo = await new AuthMe(this.service(c)).execute(new AuthMeDto(requireUserId(c), requireSessionToken(c)));
    return c.json(AuthResponse.me(vo));
  }

  /** 退会。ソーシャルログインで再認証してから消す。 */
  async delete(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'deleteMe'>;
    const userId = requireUserId(c);
    const identity = await this.deps.verifier.verify(toSocialAuthorization(body));
    await new AuthDelete(this.service(c), this.deps.cleanupQueue).execute(
      new AuthDeleteDto(userId, identity, c.get('requestId')),
    );
    if (getSessionCookie(c)) clearSessionCookie(c);
    return c.json({ message: 'SUCCESS' });
  }
}

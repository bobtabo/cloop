/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { AdminLogin } from '../../application/admin/admin-login';
import { AdminMe } from '../../application/admin/admin-me';
import { AdminService, type AdminServiceDeps } from '../../application/admin/admin-service';
import { AdminLoginDto } from '../../application/admin/dto/admin-login-dto';
import { AdminMeDto } from '../../application/admin/dto/admin-me-dto';
import type { AdminAuthVerifier } from '../../domain/admin/gateway/admin-auth-verifier';
import { AdminAuthorization } from '../../domain/admin/valueobject/admin-authorization';
import { UnauthenticatedError } from '../../errors/unauthenticated-error';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import { assign } from '../../support/mappers/assign';
import { clearAdminSessionCookie, setAdminSessionCookie } from '../http/admin-session-cookie';
import type { AdminSessionStore } from '../http/admin-session-store';
import type { AppEnv, BodyOf } from '../http/env';
import { requireAdminSession } from '../middleware/admin-authenticate';
import { AdminAuthResponse } from '../response/admin-auth-response';

export type AdminAuthControllerDeps = AdminServiceDeps & {
  transactions: TransactionRunner;
  verifier: AdminAuthVerifier;
  sessions: AdminSessionStore;
};

/**
 * 管理者の認証の Controller クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminAuthController {
  private readonly service: AdminService;

  /**
   * コンストラクタです。
   *
   * @param deps - 管理者のリポジトリ・Google の確認・ログイン状態の置き場所など
   */
  constructor(private readonly deps: AdminAuthControllerDeps) {
    this.service = new AdminService(deps);
  }

  /**
   * 管理者としてログインし、ログイン状態をクッキーで返します。
   *
   * @param c - リクエストのコンテキスト
   * @returns ログインした管理者
   */
  async login(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'adminLogin'>;
    const identity = await this.deps.verifier.verify(assign(new AdminAuthorization(), body));
    const login = await new AdminLogin(this.service, this.deps.transactions).execute(new AdminLoginDto(identity));
    const session = await this.deps.sessions.start(login.adminId);
    setAdminSessionCookie(c, session);
    c.get('logger').info('admin_login', { admin_id: login.adminId });
    return c.json(AdminAuthResponse.me(login.me));
  }

  /**
   * 管理者のログイン状態とクッキーを削除します。
   *
   * @param c - リクエストのコンテキスト
   * @returns 成功のメッセージ
   */
  async logout(c: Context<AppEnv>) {
    await this.deps.sessions.end(requireAdminSession(c));
    clearAdminSessionCookie(c);
    return c.json({ message: 'SUCCESS' });
  }

  /**
   * ログイン中の管理者を返します。
   *
   * @param c - リクエストのコンテキスト
   * @returns ログイン中の管理者
   */
  async me(c: Context<AppEnv>) {
    const session = requireAdminSession(c);
    try {
      const vo = await new AdminMe(this.service).execute(new AdminMeDto(session.adminId));
      return c.json(AdminAuthResponse.me(vo));
    } catch (error) {
      // 管理者から外されたときだけ、ログイン状態も消す（DB の一時的な失敗では消さない）
      if (error instanceof UnauthenticatedError) {
        await this.deps.sessions.end(session);
        clearAdminSessionCookie(c);
      }
      throw error;
    }
  }
}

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
import { ManagementAccountMeVo } from '../../domain/admin/valueobject/management-account-me-vo';
import type { JobQueue } from '../../domain/job/gateway/job-queue';
import { UnauthenticatedError } from '../../errors/unauthenticated-error';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import { assign } from '../../support/mappers/assign';
import { clearAdminSessionCookie, setAdminSessionCookie } from '../http/admin-session-cookie';
import type { AdminSessionStore } from '../http/admin-session-store';
import type { AppEnv, BodyOf } from '../http/env';
import { requireAdminSession } from '../middleware/admin-authenticate';
import { AdminAuthResponse } from '../response/admin-auth-response';

/** Controller の依存。 */
export type AdminAuthControllerDeps = Omit<AdminServiceDeps, 'logger'> & {
  transactions: TransactionRunner;
  verifier: AdminAuthVerifier;
  sessions: AdminSessionStore;
  /** 利用申請の通知のキュー。 */
  jobQueue: Pick<JobQueue, 'sendApprovalRequest'>;
};

/**
 * 管理サイトの認証（ログイン・ログアウト・ログイン中のアカウント）の Controller クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminAuthController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存
   */
  constructor(private readonly deps: AdminAuthControllerDeps) {}

  /**
   * リクエストのロガーを使う Service を作ります。
   *
   * @param c - Hono のコンテキスト
   * @returns 管理サイトのアカウントの Service
   */
  private service(c: Context<AppEnv>): AdminService {
    return new AdminService({ ...this.deps, logger: c.get('logger') });
  }

  /**
   * ログインします。
   *
   * @param c - Hono のコンテキスト
   * @returns ログインしたアカウントの応答
   */
  async login(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'adminLogin'>;
    const identity = await this.deps.verifier.verify(assign(new AdminAuthorization(), body));
    const login = await new AdminLogin(this.service(c), this.deps.transactions, this.deps.jobQueue).execute(
      new AdminLoginDto(identity, c.get('requestId')),
    );
    const session = await this.deps.sessions.start(login.account.requiredId);
    setAdminSessionCookie(c, session);
    c.get('logger').info('admin_login', { account_id: login.account.requiredId, is_new: login.isNew });
    return c.json(AdminAuthResponse.me(ManagementAccountMeVo.of(login.account)));
  }

  /**
   * ログアウトします。
   *
   * @param c - Hono のコンテキスト
   * @returns 成功の応答
   */
  async logout(c: Context<AppEnv>) {
    await this.deps.sessions.end(requireAdminSession(c));
    clearAdminSessionCookie(c);
    return c.json({ message: 'SUCCESS' });
  }

  /**
   * ログイン中のアカウントを返します。
   *
   * @param c - Hono のコンテキスト
   * @returns ログイン中のアカウントの応答
   */
  async me(c: Context<AppEnv>) {
    const session = requireAdminSession(c);
    try {
      const vo = await new AdminMe(this.service(c)).execute(new AdminMeDto(session.adminId));
      return c.json(AdminAuthResponse.me(vo));
    } catch (error) {
      // アカウントが無い・拒否・停止されたときだけ、ログイン状態も消す（DB の一時的な失敗では消さない）
      if (error instanceof UnauthenticatedError) {
        await this.deps.sessions.end(session);
        clearAdminSessionCookie(c);
      }
      throw error;
    }
  }
}

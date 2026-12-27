/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { Provider } from '@cloop/shared';
import type { SocialAuthVerifier } from '../../domain/user/gateway/social-auth-verifier';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import { UserProviderAddDto } from '../../application/user/dto/user-provider-add-dto';
import { UserProviderDeleteDto } from '../../application/user/dto/user-provider-delete-dto';
import { UserProviderListDto } from '../../application/user/dto/user-provider-list-dto';
import { UserProviderAdd } from '../../application/user/user-provider-add';
import { UserProviderDelete } from '../../application/user/user-provider-delete';
import { UserProviderList } from '../../application/user/user-provider-list';
import { UserService, type UserServiceDeps } from '../../application/user/user-service';
import { NotFoundError } from '../../support/errors/not-found-error';
import type { AppEnv, BodyOf } from '../http/env';
import { requireLoginSession, requireUserId } from '../middleware/authenticate';
import { ProviderResponse } from '../response/provider-response';
import { toSocialAuthorization } from './social-authorization-request';

export type ProviderControllerDeps = Omit<UserServiceDeps, 'logger'> & {
  transactions: TransactionRunner;
  /** ソーシャルログイン（Google・LINE・Amazon）の認証結果の検証。 */
  verifier: SocialAuthVerifier;
};

/**
 * 認証プロバイダーの連携の API の Controller クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ProviderController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存する部品
   */
  constructor(private readonly deps: ProviderControllerDeps) {}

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
   * 認証プロバイダーの連携の状態を返します。
   *
   * @param c - リクエストのコンテキスト
   * @returns 連携の状態の応答
   */
  async list(c: Context<AppEnv>) {
    const session = requireLoginSession(c);
    const vos = await new UserProviderList(this.service(c)).execute(
      new UserProviderListDto(session.userId, session.provider),
    );
    return c.json(ProviderResponse.list(vos));
  }

  /**
   * プロバイダーを追加します。追加するプロバイダーで認証してから紐付けます。
   *
   * @param c - リクエストのコンテキスト
   * @returns 追加したプロバイダーの応答
   */
  async add(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'createProvider'>;
    const session = requireLoginSession(c);
    const identity = await this.deps.verifier.verify(toSocialAuthorization(body));
    const vo = await new UserProviderAdd(this.service(c)).execute(
      new UserProviderAddDto(session.userId, session.provider, identity),
    );
    return c.json(ProviderResponse.link(vo));
  }

  /**
   * プロバイダーを解除します。
   *
   * @param c - リクエストのコンテキスト
   * @returns 成功の応答
   */
  async delete(c: Context<AppEnv>) {
    const { provider } = c.get('input').path as { provider: unknown };
    // validate が区分値を確かめる（ここは型を絞るだけ）
    if (!Provider.is(provider)) throw new NotFoundError();
    await new UserProviderDelete(this.service(c), this.deps.transactions).execute(
      new UserProviderDeleteDto(requireUserId(c), provider),
    );
    return c.json({ message: 'SUCCESS' });
  }
}

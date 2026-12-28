/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Provider } from '@cloop/shared';

import type { SocialAuthVerifier } from '../../../domain/user/gateway/social-auth-verifier';
import type { SocialAuthorization } from '../../../domain/user/valueobject/social-authorization';
import { AVATAR_URL_MAX_LENGTH, EMAIL_MAX_LENGTH, fitOrNull } from '../../../domain/user/valueobject/social-identity';
import { AmazonAuthVerifier, type AmazonOptions } from '../amazon/amazon-auth-verifier';
import { invalidAuthorization, type ProviderDeps } from './social-auth-helpers';
import { GoogleAuthVerifier, type GoogleOptions } from '../google/google-auth-verifier';
import { LineAuthVerifier, type LineOptions } from '../line/line-auth-verifier';

/** プロバイダーのユーザー識別子の長さの上限（DB の列、#20）。 */
const PROVIDER_USER_ID_MAX_LENGTH = 255;

/**
 * プロバイダーごとの登録。
 * 登録の無いプロバイダーは null（ローカルで未登録のときなど）。
 */
export type SocialLoginOptions = {
  google: GoogleOptions | null;
  line: LineOptions | null;
  amazon: AmazonOptions | null;
};

/**
 * ソーシャルログインの認証結果を検証するクラスです（#25）。
 * プロバイダーごとの検証のクラスに振り分け、DB の列に入らない値を null にします。
 * 登録の無いプロバイダーは invalid_authorization にします（クライアントは登録したプロバイダーだけを出します）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SocialLoginVerifier implements SocialAuthVerifier {
  private readonly verifiers: Record<Provider, SocialAuthVerifier | null>;

  /**
   * コンストラクタです。
   *
   * @param deps - 外部 API の呼び出し・ロガー
   * @param options - プロバイダーごとの登録
   */
  constructor(
    private readonly deps: ProviderDeps,
    options: SocialLoginOptions,
  ) {
    this.verifiers = {
      google: options.google ? new GoogleAuthVerifier(deps, options.google) : null,
      line: options.line ? new LineAuthVerifier(deps, options.line) : null,
      amazon: options.amazon ? new AmazonAuthVerifier(deps, options.amazon) : null,
    };
  }

  /**
   * {@inheritDoc SocialAuthVerifier.verify}
   */
  async verify(authorization: SocialAuthorization) {
    const verifier = this.verifiers[authorization.provider];
    if (!verifier) throw invalidAuthorization(this.deps.logger, authorization.provider, 'provider_not_configured');
    const identity = await verifier.verify(authorization);
    if (identity.providerUserId.length > PROVIDER_USER_ID_MAX_LENGTH) {
      throw invalidAuthorization(this.deps.logger, authorization.provider, 'provider_user_id_too_long');
    }
    return {
      ...identity,
      email: fitOrNull(identity.email, EMAIL_MAX_LENGTH),
      avatarUrl: fitOrNull(identity.avatarUrl, AVATAR_URL_MAX_LENGTH),
    };
  }
}

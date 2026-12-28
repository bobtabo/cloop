/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { SocialAuthVerifier } from '../../../domain/user/gateway/social-auth-verifier';
import type { SocialAuthorization } from '../../../domain/user/valueobject/social-authorization';
import type { SocialIdentity } from '../../../domain/user/valueobject/social-identity';
import {
  exchangeCode,
  invalidAuthorization,
  PROVIDER_TIMEOUT_MS,
  type ProviderDeps,
  providerMisconfigured,
  stringOrNull,
} from '../common/social-auth-helpers';

const TOKEN_URL = 'https://api.amazon.com/auth/o2/token';
const PROFILE_URL = 'https://api.amazon.com/user/profile';

/** Login with Amazon のセキュリティプロファイル（#27・#152）。 */
export type AmazonOptions = { clientId: string; clientSecret: string };

/**
 * Amazon（OAuth 2.0、OIDC ではない）の認証結果を検証するクラスです。
 * 交換で得たアクセストークンでプロフィール API を呼び、user_id を得ます（#25）。
 * アバターは取得できません。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AmazonAuthVerifier implements SocialAuthVerifier {
  /**
   * コンストラクタです。
   *
   * @param deps - 外部 API の呼び出し・ロガー
   * @param options - クライアント ID・シークレット
   */
  constructor(
    private readonly deps: ProviderDeps,
    private readonly options: AmazonOptions,
  ) {}

  /**
   * {@inheritDoc SocialAuthVerifier.verify}
   */
  async verify(authorization: SocialAuthorization): Promise<SocialIdentity> {
    const { deps, options } = this;
    const tokens = await exchangeCode(deps, 'amazon', TOKEN_URL, {
      code: authorization.code,
      code_verifier: authorization.codeVerifier,
      redirect_uri: authorization.redirectUri,
      client_id: options.clientId,
      client_secret: options.clientSecret,
    });
    const accessToken = stringOrNull(tokens.access_token);
    if (!accessToken) throw invalidAuthorization(deps.logger, 'amazon', 'access_token_missing');

    const response = await deps.fetch(
      PROFILE_URL,
      { method: 'GET', headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' } },
      { service: 'amazon', timeoutMs: PROVIDER_TIMEOUT_MS, retries: 1 },
    );
    if (response.status === 400 || response.status === 401) {
      throw invalidAuthorization(deps.logger, 'amazon', `profile_status_${response.status}`);
    }
    const profile = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    if (!response.ok || !profile)
      throw providerMisconfigured(deps.logger, 'amazon', `profile_status_${response.status}`);
    const userId = stringOrNull(profile.user_id);
    if (!userId) throw invalidAuthorization(deps.logger, 'amazon', 'profile_user_id_missing');
    return {
      provider: 'amazon',
      providerUserId: userId,
      // 確認済みかは分からないため、アカウントの紐付けには使わない（#25・#27）
      email: stringOrNull(profile.email),
      avatarUrl: null,
    };
  }
}

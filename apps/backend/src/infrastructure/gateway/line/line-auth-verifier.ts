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

const TOKEN_URL = 'https://api.line.me/oauth2/v2.1/token';
const VERIFY_URL = 'https://api.line.me/oauth2/v2.1/verify';

/** LINE ログインのチャネル（Web とアプリで同じチャネルを使う。#27・#152）。 */
export type LineOptions = { channelId: string; channelSecret: string };

/**
 * LINE（OIDC。LINE ログイン v2.1）の認証結果を検証するクラスです。
 *
 * ID トークンは、LINE の検証 API で確かめます（署名・発行者・aud（チャネル ID）・有効期限・nonce を LINE が確かめます。#25）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class LineAuthVerifier implements SocialAuthVerifier {
  /**
   * コンストラクタです。
   *
   * @param deps - 外部 API の呼び出し・ロガー
   * @param options - チャネル ID・チャネルシークレット
   */
  constructor(
    private readonly deps: ProviderDeps,
    private readonly options: LineOptions,
  ) {}

  /**
   * {@inheritDoc SocialAuthVerifier.verify}
   */
  async verify(authorization: SocialAuthorization): Promise<SocialIdentity> {
    const { deps, options } = this;
    if (!authorization.nonce) throw invalidAuthorization(deps.logger, 'line', 'nonce_required');
    const tokens = await exchangeCode(deps, 'line', TOKEN_URL, {
      code: authorization.code,
      code_verifier: authorization.codeVerifier,
      redirect_uri: authorization.redirectUri,
      client_id: options.channelId,
      client_secret: options.channelSecret,
    });
    const idToken = stringOrNull(tokens.id_token);
    if (!idToken) throw invalidAuthorization(deps.logger, 'line', 'id_token_missing');

    const response = await deps.fetch(
      VERIFY_URL,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body: new URLSearchParams({
          id_token: idToken,
          client_id: options.channelId,
          nonce: authorization.nonce,
        }).toString(),
      },
      { service: 'line', timeoutMs: PROVIDER_TIMEOUT_MS, retries: 1 },
    );
    const claims = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    if (response.status === 400) {
      throw invalidAuthorization(deps.logger, 'line', `id_token_${stringOrNull(claims?.error) ?? 'invalid'}`);
    }
    if (!response.ok || !claims) throw providerMisconfigured(deps.logger, 'line', `verify_status_${response.status}`);
    const sub = stringOrNull(claims.sub);
    if (!sub || claims.aud !== options.channelId) {
      throw invalidAuthorization(deps.logger, 'line', 'id_token_claims_invalid');
    }
    return {
      provider: 'line',
      providerUserId: sub,
      // メールアドレスは、取得の権限の申請が通り、ユーザーが同意したときだけある（#25）
      email: stringOrNull(claims.email),
      avatarUrl: stringOrNull(claims.picture),
    };
  }
}

import type { Provider } from '@cloop/shared';

import type { SocialAuthVerifier } from '../../../domain/user/gateway/social-auth-verifier';
import type { SocialAuthorization } from '../../../domain/user/valueobject/social-authorization';
import { AVATAR_URL_MAX_LENGTH, EMAIL_MAX_LENGTH, fitOrNull } from '../../../domain/user/valueobject/social-identity';
import { type AmazonOptions, createAmazonVerifier } from './amazon';
import { invalidAuthorization, type ProviderDeps } from './common';
import { createGoogleVerifier, type GoogleOptions } from './google';
import { createLineVerifier, type LineOptions } from './line';

/** プロバイダーのユーザー識別子の長さの上限（DB の列。#20）。 */
const PROVIDER_USER_ID_MAX_LENGTH = 255;

/** プロバイダーごとの登録。登録の無いプロバイダーは null（ローカルで未登録のときなど）。 */
export type SocialLoginOptions = {
  google: GoogleOptions | null;
  line: LineOptions | null;
  amazon: AmazonOptions | null;
};

/**
 * ソーシャルログインの認証結果の検証（#25）。プロバイダーごとの検証に振り分け、DB の列に入らない値を null にする。
 * 登録の無いプロバイダーは invalid_authorization にする（クライアントは登録したプロバイダーだけを出す）。
 */
export function createSocialAuthVerifier(deps: ProviderDeps, options: SocialLoginOptions): SocialAuthVerifier {
  const verifiers: Record<
    Provider,
    ((authorization: SocialAuthorization) => ReturnType<SocialAuthVerifier['verify']>) | null
  > = {
    google: options.google ? createGoogleVerifier(deps, options.google) : null,
    line: options.line ? createLineVerifier(deps, options.line) : null,
    amazon: options.amazon ? createAmazonVerifier(deps, options.amazon) : null,
  };
  return {
    async verify(authorization) {
      const verify = verifiers[authorization.provider];
      if (!verify) throw invalidAuthorization(deps.logger, authorization.provider, 'provider_not_configured');
      const identity = await verify(authorization);
      if (identity.providerUserId.length > PROVIDER_USER_ID_MAX_LENGTH) {
        throw invalidAuthorization(deps.logger, authorization.provider, 'provider_user_id_too_long');
      }
      return {
        ...identity,
        email: fitOrNull(identity.email, EMAIL_MAX_LENGTH),
        avatarUrl: fitOrNull(identity.avatarUrl, AVATAR_URL_MAX_LENGTH),
      };
    },
  };
}

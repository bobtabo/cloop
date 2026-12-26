import type { SocialAuthorization } from '../../domain/user/valueobject/social-authorization';
import type { BodyOf } from '../http/env';

/** 本文のソーシャルログインの認証結果を、ドメインの形にする（ログイン・プロバイダーの追加・退会の再認証で同じ形）。 */
export function toSocialAuthorization(body: BodyOf<'login'>): SocialAuthorization {
  return {
    provider: body.provider,
    platform: body.platform,
    code: body.code,
    codeVerifier: body.code_verifier,
    redirectUri: body.redirect_uri,
    nonce: body.nonce ?? null,
  };
}

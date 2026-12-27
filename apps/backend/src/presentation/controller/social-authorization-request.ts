/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { SocialAuthorization } from '../../domain/user/valueobject/social-authorization';
import type { BodyOf } from '../http/env';

/**
 * 本文のソーシャルログインの認証結果を、ドメインの形にします（ログイン・プロバイダーの追加・退会の再認証で同じ形）。
 *
 * @param body - リクエストの本文
 * @returns ソーシャルログインの認証結果
 */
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

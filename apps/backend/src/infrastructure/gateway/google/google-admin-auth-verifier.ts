/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AdminAuthVerifier } from '../../../domain/admin/gateway/admin-auth-verifier';
import type { AdminAuthorization } from '../../../domain/admin/valueobject/admin-authorization';
import type { AdminIdentity } from '../../../domain/admin/valueobject/admin-identity';
import { AVATAR_URL_MAX_LENGTH, EMAIL_MAX_LENGTH, fitOrNull } from '../../../domain/user/valueobject/social-identity';
import { invalidAuthorization, type ProviderDeps, stringOrNull } from '../common/social-auth-helpers';
import { GoogleAuthVerifier, type GoogleOptions } from './google-auth-verifier';

const NAME_MAX_LENGTH = 100;

/**
 * 管理サイトの Google のログインを確かめるクラスです。
 * Google の Web のクライアントで認可コードを交換し、Web のクライアントの ID トークンだけを受け付けます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class GoogleAdminAuthVerifier implements AdminAuthVerifier {
  private readonly google: GoogleAuthVerifier | null;

  /**
   * コンストラクタです。
   *
   * @param deps - 外部 API の呼び出し・ロガー
   * @param options - Google のクライアント（未設定なら null）
   * @param now - 現在の日時
   */
  constructor(
    private readonly deps: ProviderDeps,
    options: GoogleOptions | null,
    now?: () => Date,
  ) {
    // 管理サイトは Web のクライアントだけを使う（スマホのクライアントの ID トークンは受け付けない）
    this.google = options
      ? new GoogleAuthVerifier(deps, { web: options.web, iosClientId: null, androidClientId: null }, now)
      : null;
  }

  /**
   * {@inheritDoc AdminAuthVerifier.verify}
   */
  async verify(authorization: AdminAuthorization): Promise<AdminIdentity> {
    if (!this.google) throw invalidAuthorization(this.deps.logger, 'google', 'provider_not_configured');
    const claims = await this.google.verifyClaims({ ...authorization, provider: 'google', platform: 'web' });
    return {
      // Google が確かめたメールアドレスだけを使う
      email: claims.email_verified === true ? fitOrNull(stringOrNull(claims.email), EMAIL_MAX_LENGTH) : null,
      name: fitOrNull(stringOrNull(claims.name), NAME_MAX_LENGTH),
      avatarUrl: fitOrNull(stringOrNull(claims.picture), AVATAR_URL_MAX_LENGTH),
    };
  }
}

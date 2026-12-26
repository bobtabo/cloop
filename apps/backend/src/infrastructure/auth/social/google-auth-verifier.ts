import type { SocialAuthVerifier } from '../../../domain/user/gateway/social-auth-verifier';
import { createLocalJWKSet, errors, type JSONWebKeySet, jwtVerify } from 'jose';

import type { SocialAuthorization } from '../../../domain/user/valueobject/social-authorization';
import type { SocialIdentity } from '../../../domain/user/valueobject/social-identity';
import { ExternalServiceError } from '../../../domain/error';
import {
  exchangeCode,
  invalidAuthorization,
  PROVIDER_TIMEOUT_MS,
  type ProviderDeps,
  stringOrNull,
} from './social-auth-helpers';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
/** 公開鍵の一覧を保持する時間。鍵が入れ替わって見つからないときは、時間内でも取り直す。 */
const JWKS_TTL_MS = 60 * 60 * 1000;

/**
 * Google の登録（#25・#152）。Web はクライアントシークレットで、iOS・Android はシークレットなし（PKCE だけ）で交換する。
 * ID トークンの aud は、その環境のどのクライアント ID でもよい。
 */
export type GoogleOptions = {
  web: { clientId: string; clientSecret: string };
  iosClientId: string | null;
  androidClientId: string | null;
};

/** Google（OIDC）の認証結果の検証。 */
export class GoogleAuthVerifier implements SocialAuthVerifier {
  private jwks: { set: ReturnType<typeof createLocalJWKSet>; fetchedAt: number } | null = null;
  private readonly audiences: string[];

  constructor(
    private readonly deps: ProviderDeps,
    private readonly options: GoogleOptions,
    private readonly now: () => Date = () => new Date(),
  ) {
    this.audiences = [options.web.clientId, options.iosClientId, options.androidClientId].filter(
      (id): id is string => id !== null,
    );
  }

  async verify(authorization: SocialAuthorization): Promise<SocialIdentity> {
    const { deps } = this;
    const client = this.clientFor(authorization.platform);
    if (!client) throw invalidAuthorization(deps.logger, 'google', `platform_not_configured_${authorization.platform}`);
    if (!authorization.nonce) throw invalidAuthorization(deps.logger, 'google', 'nonce_required');

    const tokens = await exchangeCode(deps, 'google', TOKEN_URL, {
      code: authorization.code,
      code_verifier: authorization.codeVerifier,
      redirect_uri: authorization.redirectUri,
      client_id: client.clientId,
      ...(client.clientSecret ? { client_secret: client.clientSecret } : {}),
    });
    const idToken = stringOrNull(tokens.id_token);
    if (!idToken) throw invalidAuthorization(deps.logger, 'google', 'id_token_missing');

    let claims;
    try {
      claims = await this.verifyIdToken(idToken, authorization.nonce);
    } catch (error) {
      if (error instanceof errors.JOSEError || (error instanceof Error && error.message === 'nonce_mismatch')) {
        throw invalidAuthorization(
          deps.logger,
          'google',
          `id_token_${error instanceof errors.JOSEError ? error.code : error.message}`,
        );
      }
      throw error;
    }
    const sub = stringOrNull(claims.sub);
    if (!sub) throw invalidAuthorization(deps.logger, 'google', 'id_token_sub_missing');
    return {
      provider: 'google',
      providerUserId: sub,
      email: stringOrNull(claims.email),
      avatarUrl: stringOrNull(claims.picture),
    };
  }

  /** プラットフォームのクライアント（iOS・Android はシークレットなし）。登録が無ければ null。 */
  private clientFor(platform: SocialAuthorization['platform']) {
    if (platform === 'web') return this.options.web;
    const clientId = platform === 'ios' ? this.options.iosClientId : this.options.androidClientId;
    return clientId ? { clientId, clientSecret: null } : null;
  }

  /** 公開鍵の一覧（保持する時間の内は取り直さない。force で取り直す）。 */
  private async loadJwks(force: boolean) {
    if (!force && this.jwks && this.now().getTime() - this.jwks.fetchedAt < JWKS_TTL_MS) return this.jwks.set;
    const response = await this.deps.fetch(
      JWKS_URL,
      { method: 'GET' },
      { service: 'google', timeoutMs: PROVIDER_TIMEOUT_MS, retries: 1 },
    );
    if (!response.ok) throw new ExternalServiceError('google', { message: `jwks responded ${response.status}` });
    this.jwks = { set: createLocalJWKSet((await response.json()) as JSONWebKeySet), fetchedAt: this.now().getTime() };
    return this.jwks.set;
  }

  private async verifyIdToken(idToken: string, nonce: string) {
    const verifyWith = async (force: boolean) =>
      jwtVerify(idToken, await this.loadJwks(force), {
        issuer: ISSUERS,
        audience: this.audiences,
        algorithms: ['RS256'],
        currentDate: this.now(),
      });
    let result;
    try {
      result = await verifyWith(false);
    } catch (error) {
      if (!(error instanceof errors.JWKSNoMatchingKey)) throw error;
      // 鍵が入れ替わった：取り直してもう一度
      result = await verifyWith(true);
    }
    if (result.payload.nonce !== nonce) throw new Error('nonce_mismatch');
    return result.payload;
  }
}

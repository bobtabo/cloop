import { createLocalJWKSet, errors, type JSONWebKeySet, jwtVerify } from 'jose';

import type { SocialAuthorization } from '../../../domain/user/valueobject/social-authorization';
import type { SocialIdentity } from '../../../domain/user/valueobject/social-identity';
import { ExternalServiceError } from '../../../domain/error';
import { exchangeCode, invalidAuthorization, PROVIDER_TIMEOUT_MS, type ProviderDeps, stringOrNull } from './common';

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
export function createGoogleVerifier(deps: ProviderDeps, options: GoogleOptions, now: () => Date = () => new Date()) {
  let jwks: { set: ReturnType<typeof createLocalJWKSet>; fetchedAt: number } | null = null;
  const loadJwks = async (force: boolean) => {
    if (!force && jwks && now().getTime() - jwks.fetchedAt < JWKS_TTL_MS) return jwks.set;
    const response = await deps.fetch(
      JWKS_URL,
      { method: 'GET' },
      { service: 'google', timeoutMs: PROVIDER_TIMEOUT_MS, retries: 1 },
    );
    if (!response.ok) throw new ExternalServiceError('google', { message: `jwks responded ${response.status}` });
    jwks = { set: createLocalJWKSet((await response.json()) as JSONWebKeySet), fetchedAt: now().getTime() };
    return jwks.set;
  };
  const audiences = [options.web.clientId, options.iosClientId, options.androidClientId].filter(
    (id): id is string => id !== null,
  );
  const clientFor = (platform: SocialAuthorization['platform']) => {
    if (platform === 'web') return options.web;
    const clientId = platform === 'ios' ? options.iosClientId : options.androidClientId;
    return clientId ? { clientId, clientSecret: null } : null;
  };

  const verifyIdToken = async (idToken: string, nonce: string) => {
    const verifyWith = async (force: boolean) =>
      jwtVerify(idToken, await loadJwks(force), {
        issuer: ISSUERS,
        audience: audiences,
        algorithms: ['RS256'],
        currentDate: now(),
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
  };

  return async (authorization: SocialAuthorization): Promise<SocialIdentity> => {
    const client = clientFor(authorization.platform);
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
      claims = await verifyIdToken(idToken, authorization.nonce);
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
  };
}

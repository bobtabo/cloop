import type { Logger } from '../../../support/logging/logger';
import { BusinessRuleError, ExternalServiceError } from '../../../domain/error';
import type { ExternalFetch } from '../../external/external-fetch';

/** プロバイダーの呼び出しのタイムアウト。同期の API（API Gateway の 29 秒）に、交換・検証の 2 回を収める。 */
export const PROVIDER_TIMEOUT_MS = 8_000;

export type ProviderDeps = { fetch: ExternalFetch; logger: Logger };

/** 認可コード・PKCE の値・nonce の検証の失敗（400 invalid_authorization）。reason はログに出す。 */
export function invalidAuthorization(logger: Logger, provider: string, reason: string): BusinessRuleError {
  logger.warn('social_auth_rejected', { provider, reason });
  return new BusinessRuleError('invalid_authorization', reason);
}

/** cloop の登録（クライアント ID・シークレット）の誤り。利用者には 503 にし、ログに error を出す。 */
export function providerMisconfigured(logger: Logger, provider: string, reason: string): ExternalServiceError {
  logger.error('social_auth_misconfigured', { provider, reason });
  return new ExternalServiceError(provider, { message: reason });
}

/** OAuth 2.0 のエラーの応答（RFC 6749 §5.2）のうち、cloop の登録の誤りを示すもの。 */
const CLIENT_ERRORS: ReadonlySet<string> = new Set(['invalid_client', 'unauthorized_client']);

/**
 * 認可コードをトークンに交換する（application/x-www-form-urlencoded の POST。#25）。
 * - 認可コード・PKCE の値・リダイレクト URI の誤り（invalid_grant など）は invalid_authorization
 * - クライアント ID・シークレットの誤りは 503（ログに error）
 * 再試行しない（認可コードは 1 回しか使えない）。
 */
export async function exchangeCode(
  deps: ProviderDeps,
  provider: string,
  url: string,
  params: Record<string, string>,
): Promise<Record<string, unknown>> {
  const response = await deps.fetch(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({ grant_type: 'authorization_code', ...params }).toString(),
    },
    { service: provider, timeoutMs: PROVIDER_TIMEOUT_MS },
  );
  const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok) {
    const error = typeof body?.error === 'string' ? body.error : `status_${response.status}`;
    if (CLIENT_ERRORS.has(error)) throw providerMisconfigured(deps.logger, provider, `token_${error}`);
    throw invalidAuthorization(deps.logger, provider, `token_${error}`);
  }
  if (!body) throw invalidAuthorization(deps.logger, provider, 'token_response_unreadable');
  return body;
}

/** 文字列の項目（無ければ null）。 */
export const stringOrNull = (value: unknown): string | null =>
  typeof value === 'string' && value !== '' ? value : null;

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Logger } from '../../../support/logging/logger';
import { BusinessRuleError } from '../../../support/errors/business-rule-error';
import { ExternalServiceError } from '../../../support/errors/external-service-error';
import type { ExternalFetch } from '../../external/external-fetch';

/** プロバイダーの呼び出しのタイムアウト。同期の API（API Gateway の 29 秒）に、交換・検証の 2 回を収める。 */
export const PROVIDER_TIMEOUT_MS = 8_000;

export type ProviderDeps = { fetch: ExternalFetch; logger: Logger };

/**
 * 認可コード・PKCE の値・nonce の検証の失敗（400 invalid_authorization）のエラーを作り、理由をログに出します。
 *
 * @param logger - ロガー
 * @param provider - プロバイダー
 * @param reason - 理由
 * @returns 業務ルールのエラー
 */
export function invalidAuthorization(logger: Logger, provider: string, reason: string): BusinessRuleError {
  logger.warn('social_auth_rejected', { provider, reason });
  return new BusinessRuleError('invalid_authorization', reason);
}

/**
 * cloop の登録（クライアント ID・シークレット）の誤りのエラーを作ります。利用者には 503 にし、ログに error を出します。
 *
 * @param logger - ロガー
 * @param provider - プロバイダー
 * @param reason - 理由
 * @returns 外部サービスのエラー
 */
export function providerMisconfigured(logger: Logger, provider: string, reason: string): ExternalServiceError {
  logger.error('social_auth_misconfigured', { provider, reason });
  return new ExternalServiceError(provider, { message: reason });
}

/** OAuth 2.0 のエラーの応答（RFC 6749 §5.2）のうち、cloop の登録の誤りを示すもの。 */
const CLIENT_ERRORS: ReadonlySet<string> = new Set(['invalid_client', 'unauthorized_client']);

/**
 * 認可コードをトークンに交換します（application/x-www-form-urlencoded の POST。#25）。
 *
 * 再試行しません（認可コードは 1 回しか使えません）。
 *
 * @param deps - 外部 API の呼び出し・ロガー
 * @param provider - プロバイダー
 * @param url - トークンのエンドポイント
 * @param params - 送るフォームの項目
 * @returns トークンの応答
 * @throws BusinessRuleError 認可コード・PKCE の値・リダイレクト URI の誤り（invalid_authorization）
 * @throws ExternalServiceError クライアント ID・シークレットの誤り・接続の失敗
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

/**
 * 文字列の項目を取り出します。
 *
 * @param value - 値
 * @returns 文字列。無ければ null
 */
export const stringOrNull = (value: unknown): string | null =>
  typeof value === 'string' && value !== '' ? value : null;

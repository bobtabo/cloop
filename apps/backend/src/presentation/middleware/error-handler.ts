/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ErrorCode } from '@cloop/api';
import type { Context, ErrorHandler, NotFoundHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

import type { LogLevel } from '../../support/logging/logger';
import type { ErrorKind } from '../../support/errors';
import { AppError } from '../../support/errors/app-error';
import { ExternalServiceError } from '../../support/errors/external-service-error';
import { serializeError } from '../../infrastructure/logging/logger';
import type { AppEnv } from '../http/env';

/** エラーの種類ごとの HTTP のステータス（#33）。 */
const STATUS: Record<ErrorKind, ContentfulStatusCode> = {
  validation: 400,
  bad_request: 400,
  business_rule: 400,
  not_found: 404,
  conflict: 409,
  unauthenticated: 401,
  forbidden: 403,
  rate_limited: 429,
  external_service: 503,
};

/**
 * ステータスごとのログのレベルを決めます（5xx は error、外部・回数制限・認証の失敗は warn、そのほかの 4xx は info。#33・#49）。
 *
 * @param kind - エラーの種類（アプリのエラーでなければ null）
 * @param status - HTTP のステータス
 * @returns ログのレベル
 */
const levelOf = (kind: ErrorKind | null, status: number): LogLevel => {
  if (status >= 500 && kind !== 'external_service') return 'error';
  if (kind === 'external_service' || kind === 'rate_limited' || kind === 'unauthenticated' || kind === 'forbidden') {
    return 'warn';
  }
  return 'info';
};

/** エラーのレスポンスの本文（#31・#33）。 */
type ErrorBody = { message: ErrorCode; errors?: { field: string; code: string }[] };

/**
 * エラーの応答を返します。
 *
 * @param c - リクエストのコンテキスト
 * @param status - HTTP のステータス
 * @param body - エラーの本文
 * @returns エラーの応答
 */
const respond = (c: Context<AppEnv>, status: ContentfulStatusCode, body: ErrorBody) => c.json(body, status);

/** HTTPException（Hono の組み込み）のステータスを、エラーの値にする。 */
const HTTP_EXCEPTION_CODES: Partial<Record<number, ErrorCode>> = {
  400: 'bad_request',
  401: 'unauthenticated',
  403: 'forbidden',
  404: 'not_found',
  429: 'too_many_requests',
  503: 'service_unavailable',
};

/**
 * 共通のエラーハンドラーです（#33）。HTTP のステータスへの変換は、ここだけで行います。
 *
 * 想定外のエラーは 500（internal_server_error）にし、内部の情報（スタックトレース・SQL）はレスポンスに含めません。ログには出します。
 *
 * @param error - 発生したエラー
 * @param c - リクエストのコンテキスト
 * @returns エラーの応答
 */
export const errorHandler: ErrorHandler<AppEnv> = (error, c) => {
  const logger = c.get('logger');

  if (error instanceof AppError) {
    const status = STATUS[error.kind];
    const fields: Record<string, unknown> = { kind: error.kind, code: error.code, status };
    if (error instanceof ExternalServiceError) {
      fields.service = error.service;
      if (error.cause !== undefined) fields.cause = serializeError(error.cause);
    }
    if ('reason' in error) fields.reason = error.reason;
    if ('errors' in error) fields.errors = error.errors;
    logger?.[levelOf(error.kind, status)]('request_failed', fields);
    const body: ErrorBody = { message: error.code as ErrorCode };
    if ('errors' in error && Array.isArray(error.errors)) body.errors = [...error.errors];
    return respond(c, status, body);
  }

  if (error instanceof HTTPException) {
    const code = HTTP_EXCEPTION_CODES[error.status] ?? (error.status >= 500 ? 'internal_server_error' : 'bad_request');
    const status = (error.status >= 400 ? error.status : 500) as ContentfulStatusCode;
    logger?.[levelOf(null, status)]('request_failed', { code, status, error: serializeError(error) });
    return respond(c, status, { message: code });
  }

  logger?.error('unexpected_error', { status: 500, error: serializeError(error) });
  return respond(c, 500, { message: 'internal_server_error' });
};

/**
 * 定義していないパスに 404（not_found）を返します。
 *
 * @param c - リクエストのコンテキスト
 * @returns エラーの応答
 */
export const notFoundHandler: NotFoundHandler<AppEnv> = (c) => respond(c, 404, { message: 'not_found' });

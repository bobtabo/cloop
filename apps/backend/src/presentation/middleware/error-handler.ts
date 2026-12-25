import type { ErrorCode } from '@cloop/api';
import type { Context, ErrorHandler, NotFoundHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

import type { LogLevel } from '../../application/port/logger';
import { AppError, type ErrorKind, ExternalServiceError } from '../../domain/error';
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

/** ステータスごとのログのレベル（5xx は error、外部・回数制限・認証の失敗は warn、そのほかの 4xx は info。#33・#49）。 */
const levelOf = (kind: ErrorKind | null, status: number): LogLevel => {
  if (status >= 500 && kind !== 'external_service') return 'error';
  if (kind === 'external_service' || kind === 'rate_limited' || kind === 'unauthenticated' || kind === 'forbidden') {
    return 'warn';
  }
  return 'info';
};

/** エラーのレスポンスの本文（#31・#33）。 */
type ErrorBody = { message: ErrorCode; errors?: { field: string; code: string }[] };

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
 * 共通のエラーハンドラー（#33）。HTTP のステータスへの変換はここだけで行う。
 * 想定外のエラーは 500（internal_server_error）にし、内部の情報（スタックトレース・SQL）はレスポンスに含めない。ログには出す。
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

/** 定義していないパスは 404（not_found）。 */
export const notFoundHandler: NotFoundHandler<AppEnv> = (c) => respond(c, 404, { message: 'not_found' });

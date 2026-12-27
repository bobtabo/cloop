/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

export { describeApiError, type ErrorAction, type ErrorDescription, isRetryable } from './describe';
export { type ApiError, groupFieldErrors, toApiError } from './errors';
export { createIdempotencyKey, IDEMPOTENCY_KEY_HEADER } from './idempotency';
export { type ReadOutcome, readWithRetry, type RetryOptions } from './retry';
export {
  createSession,
  type RestoreResult,
  type Session,
  type SessionOptions,
  type UnauthenticatedEvent,
} from './session';
export { type Credentials, createMemoryTokenStore, type TokenStore } from './tokens';
export { apiErrorOf, type ApiClient, type ApiClientOptions, createApiClient, networkError } from './client';

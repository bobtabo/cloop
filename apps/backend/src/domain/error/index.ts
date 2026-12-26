// アプリケーションのエラー（#33「例外の分け方」）。
// Domain・Application は HTTP を知らないエラーを、エラーの値（code）を持たせて投げる。
// HTTP のステータスへの変換は、Presentation の共通のエラーハンドラーだけで行う。

/** エラーの種類。HTTP のステータスはここから決める（presentation/middleware/error-handler）。 */
export type ErrorKind =
  | 'validation'
  | 'bad_request'
  | 'business_rule'
  | 'not_found'
  | 'conflict'
  | 'unauthenticated'
  | 'forbidden'
  | 'rate_limited'
  | 'external_service';

/** 形式の検証の違反（項目の位置と違反の種類）。 */
export type FieldViolation = { field: string; code: string };

/** 業務ルールのエラーの値（400）。 */
export type BusinessRuleCode =
  | 'date_out_of_range'
  | 'region_not_set'
  | 'invalid_item'
  | 'conflicting_items'
  | 'invalid_regeneration_target'
  | 'image_not_found'
  | 'invalid_authorization';

/** 見つからないときのエラーの値（404）。 */
export type NotFoundCode = 'not_found' | 'product_not_found';

/** 状態との衝突のエラーの値（409）。 */
export type ConflictCode =
  | 'version_conflict'
  | 'last_provider'
  | 'provider_linked_to_another_user'
  | 'provider_already_linked'
  | 'duplicated_request';

/** アプリケーションのエラーの基底。code は API のエラーの値（`message`）になる。 */
export abstract class AppError extends Error {
  abstract readonly kind: ErrorKind;

  protected constructor(
    readonly code: string,
    message?: string,
    options?: { cause?: unknown },
  ) {
    super(message ?? code, options);
    this.name = new.target.name;
  }
}

/** 形式の検証のエラー（400 `validation_error`）。違反をまとめて持つ。 */
export class ValidationError extends AppError {
  readonly kind = 'validation';

  constructor(readonly errors: readonly FieldViolation[]) {
    super('validation_error');
  }
}

/** 項目に紐付かない形式の誤り（400 `bad_request`）。JSON として読めないなど。 */
export class BadRequestError extends AppError {
  readonly kind = 'bad_request';

  constructor(message?: string, options?: { cause?: unknown }) {
    super('bad_request', message, options);
  }
}

/** 業務ルールのエラー（400）。 */
export class BusinessRuleError extends AppError {
  readonly kind = 'business_rule';

  constructor(code: BusinessRuleCode, message?: string) {
    super(code, message);
  }
}

/** 見つからない（404）。存在しない・ほかのユーザーの・論理削除済みを区別しない（#29）。 */
export class NotFoundError extends AppError {
  readonly kind = 'not_found';

  constructor(code: NotFoundCode = 'not_found', message?: string) {
    super(code, message);
  }
}

/** 状態との衝突（409）。 */
export class ConflictError extends AppError {
  readonly kind = 'conflict';

  constructor(code: ConflictCode, message?: string) {
    super(code, message);
  }
}

/** 認証のエラー（401 `unauthenticated`）。reason はログに出す失敗の理由（#49）。 */
export class UnauthenticatedError extends AppError {
  readonly kind = 'unauthenticated';

  constructor(readonly reason: string) {
    super('unauthenticated', reason);
  }
}

/** CSRF 対策の不合格（403 `forbidden`。Web アプリのクッキーを使うリクエスト。#31）。 */
export class ForbiddenError extends AppError {
  readonly kind = 'forbidden';

  constructor(readonly reason: string) {
    super('forbidden', reason);
  }
}

/** 回数制限の超過（429 `too_many_requests`）。 */
export class RateLimitError extends AppError {
  readonly kind = 'rate_limited';

  constructor(readonly limitName: string) {
    super('too_many_requests', `rate limit exceeded: ${limitName}`);
  }
}

/**
 * 外部サービスのエラー（503 `service_unavailable`）。外部のレート制限は 429（`too_many_requests`）にする。
 * Infrastructure は外部 API・DB のライブラリの例外をそのまま上に出さず、これに変換する（#33）。
 */
export class ExternalServiceError extends AppError {
  readonly kind: 'external_service' | 'rate_limited';

  constructor(
    readonly service: string,
    options: { rateLimited?: boolean; message?: string; cause?: unknown } = {},
  ) {
    super(options.rateLimited ? 'too_many_requests' : 'service_unavailable', options.message ?? service, {
      cause: options.cause,
    });
    this.kind = options.rateLimited ? 'rate_limited' : 'external_service';
  }
}

/**
 * AI の応答が決めた形になっていない（スキーマ・区分値・矩形の範囲の違反。#35「AI 入出力制御」）。
 * 生成し直せば通ることがあるため、外部サービスの一時的な失敗として扱い、ジョブを再試行する。
 */
export class InvalidAiOutputError extends ExternalServiceError {
  constructor(reason: string) {
    super('ai', { message: `invalid_ai_output: ${reason}` });
  }
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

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

/**
 * アプリケーションのエラーの基底クラスです。
 *
 * code は API のエラーの値（`message`）になります。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export abstract class AppError extends Error {
  abstract readonly kind: ErrorKind;

  /**
   * コンストラクタです。
   *
   * @param code - エラーの値
   * @param message - エラーの説明（省略時は code）
   * @param options - 原因のエラー
   */
  protected constructor(
    readonly code: string,
    message?: string,
    options?: { cause?: unknown },
  ) {
    super(message ?? code, options);
    this.name = new.target.name;
  }
}

/**
 * 形式の検証のエラー（400 `validation_error`）のクラスです。違反をまとめて持ちます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ValidationError extends AppError {
  readonly kind = 'validation';

  /**
   * コンストラクタです。
   *
   * @param errors - 違反の一覧
   */
  constructor(readonly errors: readonly FieldViolation[]) {
    super('validation_error');
  }
}

/**
 * 項目に紐付かない形式の誤り（400 `bad_request`。JSON として読めないなど）のクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class BadRequestError extends AppError {
  readonly kind = 'bad_request';

  /**
   * コンストラクタです。
   *
   * @param message - エラーの説明
   * @param options - 原因のエラー
   */
  constructor(message?: string, options?: { cause?: unknown }) {
    super('bad_request', message, options);
  }
}

/**
 * 業務ルールのエラー（400）のクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class BusinessRuleError extends AppError {
  readonly kind = 'business_rule';

  /**
   * コンストラクタです。
   *
   * @param code - エラーの値
   * @param message - エラーの説明
   */
  constructor(code: BusinessRuleCode, message?: string) {
    super(code, message);
  }
}

/**
 * 見つからないエラー（404）のクラスです。
 *
 * 存在しない・ほかのユーザーの・論理削除済みを区別しません（#29）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class NotFoundError extends AppError {
  readonly kind = 'not_found';

  /**
   * コンストラクタです。
   *
   * @param code - エラーの値
   * @param message - エラーの説明
   */
  constructor(code: NotFoundCode = 'not_found', message?: string) {
    super(code, message);
  }
}

/**
 * 状態との衝突のエラー（409）のクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ConflictError extends AppError {
  readonly kind = 'conflict';

  /**
   * コンストラクタです。
   *
   * @param code - エラーの値
   * @param message - エラーの説明
   */
  constructor(code: ConflictCode, message?: string) {
    super(code, message);
  }
}

/**
 * 認証のエラー（401 `unauthenticated`）のクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UnauthenticatedError extends AppError {
  readonly kind = 'unauthenticated';

  /**
   * コンストラクタです。
   *
   * @param reason - ログに出す失敗の理由（#49）
   */
  constructor(readonly reason: string) {
    super('unauthenticated', reason);
  }
}

/**
 * CSRF 対策の不合格（403 `forbidden`。Web アプリのクッキーを使うリクエスト。#31）のエラークラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ForbiddenError extends AppError {
  readonly kind = 'forbidden';

  /**
   * コンストラクタです。
   *
   * @param reason - ログに出す失敗の理由
   */
  constructor(readonly reason: string) {
    super('forbidden', reason);
  }
}

/**
 * 回数制限の超過（429 `too_many_requests`）のエラークラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class RateLimitError extends AppError {
  readonly kind = 'rate_limited';

  /**
   * コンストラクタです。
   *
   * @param limitName - 超えた回数制限の名前
   */
  constructor(readonly limitName: string) {
    super('too_many_requests', `rate limit exceeded: ${limitName}`);
  }
}

/**
 * 外部サービスのエラー（503 `service_unavailable`）のクラスです。外部のレート制限は 429（`too_many_requests`）にします。
 *
 * Infrastructure は、外部 API・DB のライブラリの例外をそのまま上に出さず、これに変換します（#33）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ExternalServiceError extends AppError {
  readonly kind: 'external_service' | 'rate_limited';

  /**
   * コンストラクタです。
   *
   * @param service - 外部サービスの名前
   * @param options - レート制限か・エラーの説明・原因のエラー
   */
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
 * AI の応答が決めた形になっていない（スキーマ・区分値・矩形の範囲の違反。#35「AI 入出力制御」）エラーのクラスです。
 *
 * 生成し直せば通ることがあるため、外部サービスの一時的な失敗として扱い、ジョブを再試行します。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class InvalidAiOutputError extends ExternalServiceError {
  /**
   * コンストラクタです。
   *
   * @param reason - 違反の内容
   */
  constructor(reason: string) {
    super('ai', { message: `invalid_ai_output: ${reason}` });
  }
}

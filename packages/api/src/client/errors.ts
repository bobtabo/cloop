/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ErrorCode } from '../messages';
import type { FieldError } from '../validation/types';

/** API のエラーの応答から取り出した値（#33）。 */
export type ApiError = {
  /**
   * HTTP のステータス。
   * 通信できなかったときは 0。
   */
  status: number;
  /**
   * エラーの値。
   * 知らない値もそのまま入れる（表示は errorMessageOf が汎用の文言にする）。
   * 本文に message が無いときは、ステータスに応じた値にする。
   * 通信できなかったときは network_error、
   * 対応する値の無いステータスでは unknown_error。
   */
  message: ErrorCode | (string & {});
  /** 形式の検証のエラー（validation_error）のときの、項目ごとの違反。 */
  errors: FieldError[];
};

/** 本文に message が無いときの、HTTP のステータスごとのエラーの値。 */
const STATUS_CODES: Readonly<Record<number, ErrorCode>> = {
  400: 'bad_request',
  401: 'unauthenticated',
  403: 'forbidden',
  404: 'not_found',
  409: 'version_conflict',
  429: 'too_many_requests',
  500: 'internal_server_error',
  503: 'service_unavailable',
};

/**
 * 値がオブジェクトかを判定します。
 *
 * @param value - 値
 * @returns オブジェクトなら true
 */
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object';

/**
 * 応答の本文（JSON を読んだもの）から、エラーの値を取り出します。
 * 形が違うときは、ステータスに応じた値にします。
 *
 * @param status - HTTP のステータス
 * @param body - 応答の本文
 * @returns API のエラー
 */
export function toApiError(status: number, body: unknown): ApiError {
  const message =
    isRecord(body) && typeof body.message === 'string' && body.message !== ''
      ? body.message
      : status === 0
        ? 'network_error'
        : (STATUS_CODES[status] ?? (status >= 500 ? 'internal_server_error' : 'unknown_error'));
  const errors =
    isRecord(body) && Array.isArray(body.errors)
      ? body.errors.filter(
          (error): error is FieldError =>
            isRecord(error) && typeof error.field === 'string' && typeof error.code === 'string',
        )
      : [];
  return { status, message, errors };
}

/**
 * 項目の位置ごとに違反をまとめます（入力欄の近くに表示するためです）。
 *
 * @param errors - 項目ごとの違反
 * @returns 項目の位置ごとの違反の種類
 */
export function groupFieldErrors(errors: readonly FieldError[]): Record<string, FieldError['code'][]> {
  const grouped: Record<string, FieldError['code'][]> = {};
  for (const { field, code } of errors) {
    (grouped[field] ??= []).push(code);
  }
  return grouped;
}

import type { ErrorCode } from '../messages';
import type { FieldError } from '../validation/types';

/** API のエラーの応答から取り出した値（#33）。 */
export type ApiError = {
  /** HTTP のステータス。通信できなかったときは 0。 */
  status: number;
  /** エラーの値。知らない値もそのまま入れる（表示は errorMessageOf が汎用の文言にする）。 */
  message: ErrorCode | (string & {});
  /** 形式の検証のエラー（validation_error）のときの、項目ごとの違反。 */
  errors: FieldError[];
};

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object';

/** 応答の本文（JSON を読んだもの）から、エラーの値を取り出す。形が違うときは、ステータスに応じた値にする。 */
export function toApiError(status: number, body: unknown): ApiError {
  const message =
    isRecord(body) && typeof body.message === 'string' && body.message !== ''
      ? body.message
      : status === 0
        ? 'network_error'
        : status >= 500
          ? 'internal_server_error'
          : 'bad_request';
  const errors =
    isRecord(body) && Array.isArray(body.errors)
      ? body.errors.filter(
          (error): error is FieldError =>
            isRecord(error) && typeof error.field === 'string' && typeof error.code === 'string',
        )
      : [];
  return { status, message, errors };
}

/** 項目の位置ごとに違反をまとめる（入力欄の近くに表示するため）。 */
export function groupFieldErrors(errors: readonly FieldError[]): Record<string, FieldError['code'][]> {
  const grouped: Record<string, FieldError['code'][]> = {};
  for (const { field, code } of errors) {
    (grouped[field] ??= []).push(code);
  }
  return grouped;
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '../generated/schema';
import type { FieldErrorCode } from '../validation/types';

/** API が返すエラーの値（#33）。 */
export type ErrorCode = components['schemas']['Error']['message'];

/** 非同期ジョブの失敗の値（`GET /jobs/{job_id}` の message、#33）。 */
export type JobErrorCode = 'analysis_failed' | 'suggestion_failed';

/**
 * エラーの値ごとの表示の文言（#33）。
 * API は文言を返さず、Web・スマホはここの文言を使う。
 * 表示の仕方（入力欄の近く・画面の上部・ダイアログ）と次の操作の案内は、画面ごとに決める（#41）。
 */
export const errorMessages = {
  validation_error: '入力内容に誤りがあります。各項目を確認してください。',
  bad_request: 'リクエストの内容に誤りがあります。画面を読み込み直してから、もう一度お試しください。',
  date_out_of_range: '日付が変わったため、選べない日付になりました。画面の日付を確認して、もう一度お試しください。',
  region_not_set: '活動地域が設定されていません。利用設定で活動地域を選んでください。',
  invalid_item: '指定したアイテムが見つかりません。一覧を読み込み直してから、もう一度お試しください。',
  conflicting_items: '着用したいアイテムと避けたいアイテムに、同じアイテムが入っています。',
  invalid_regeneration_target: '提案の内容が変わっています。提案を読み込み直してから、もう一度お試しください。',
  image_not_found: '画像の有効期限が切れました。画像をもう一度選んでください。',
  invalid_authorization: 'ログインできませんでした。もう一度お試しください。',
  account_not_active: 'このアカウントは利用できません。',
  account_suspended: 'このアカウントは利用停止中です。',
  unauthenticated: 'ログインの有効期限が切れました。もう一度ログインしてください。',
  forbidden: 'この操作は行えません。画面を読み込み直してから、もう一度お試しください。',
  insufficient_role: 'この操作を行う権限がありません。',
  not_found: '対象が見つかりません。削除された可能性があります。',
  product_not_found: '該当する商品が見つかりませんでした。',
  version_conflict: 'ほかの操作で内容が変わっています。最新の内容を確認して、もう一度操作してください。',
  last_provider: '最後のログイン方法は解除できません。ほかのログイン方法を追加してから解除してください。',
  provider_linked_to_another_user: 'このアカウントは、すでに別の cloop のアカウントで使われています。',
  provider_already_linked: '同じ種類のログイン方法は、すでに追加されています。',
  duplicated_request: '同じ操作を処理しています。しばらく待ってから、結果を確認してください。',
  already_decided: 'この利用申請は、すでに承認または拒否されています。画面を読み込み直してください。',
  invalid_status: 'いまの状態では、この操作はできません。画面を読み込み直してください。',
  self_operation: '自分自身の権限・利用状態は変えられません。',
  last_administrator: '最後の管理者の権限は下げられません。また、利用停止にできません。',
  maintenance_overlap: 'ほかのメンテナンスと期間が重なっています。',
  too_many_requests: '操作が集中しています。しばらく待ってから、もう一度お試しください。',
  internal_server_error: 'エラーが発生しました。しばらく待ってから、もう一度お試しください。',
  service_unavailable: '外部のサービスに接続できませんでした。しばらく待ってから、もう一度お試しください。',
  under_maintenance: 'ただいまメンテナンス中です。しばらくしてから、もう一度お試しください。',
} as const satisfies Record<ErrorCode, string>;

/** 非同期ジョブの失敗の文言。 */
export const jobErrorMessages = {
  analysis_failed: '画像を解析できませんでした。もう一度お試しください。',
  suggestion_failed: 'コーディネートを提案できませんでした。もう一度お試しください。',
} as const satisfies Record<JobErrorCode, string>;

/**
 * 項目ごとの違反の文言（入力欄の近くに表示する、#33）。
 * 上限などの値は OpenAPI のルールから画面で補う。
 */
export const fieldErrorMessages = {
  required: '入力してください。',
  too_long: '長すぎます。',
  too_short: '短すぎます。',
  out_of_range: '範囲外の値です。',
  invalid_format: '形式が正しくありません。',
  invalid_value: '選べない値です。',
  duplicated: '重複しています。',
} as const satisfies Record<FieldErrorCode, string>;

/** 知らないエラーの値を受け取ったときの、HTTP のステータスごとの汎用の文言（#33）。 */
const fallbackMessages: Record<number, string> = {
  400: errorMessages.bad_request,
  401: errorMessages.unauthenticated,
  403: errorMessages.forbidden,
  404: errorMessages.not_found,
  409: errorMessages.version_conflict,
  429: errorMessages.too_many_requests,
  503: errorMessages.service_unavailable,
};

/** 通信できなかったときの文言。 */
export const networkErrorMessage = '通信できませんでした。電波の状態を確認して、もう一度お試しください。';

/**
 * 値が表のキーかを判定します。
 *
 * @param table - 文言の表
 * @param key - 値
 * @returns 表のキーなら true
 */
const isKey = <T extends object>(table: T, key: unknown): key is keyof T =>
  typeof key === 'string' && Object.prototype.hasOwnProperty.call(table, key);

/**
 * エラーの値の文言を返します。
 * 知らない値なら、HTTP のステータスごとの汎用の文言を返します。
 *
 * @param code - エラーの値
 * @param status - HTTP のステータス
 * @returns 文言
 */
export function errorMessageOf(code: string | null | undefined, status?: number): string {
  if (isKey(errorMessages, code)) {
    return errorMessages[code];
  }
  if (isKey(jobErrorMessages, code)) {
    return jobErrorMessages[code];
  }
  if (code === 'network_error' || status === 0) {
    return networkErrorMessage;
  }
  return (status !== undefined ? fallbackMessages[status] : undefined) ?? errorMessages.internal_server_error;
}

/**
 * 項目ごとの違反の文言を返します。
 *
 * @param code - 違反の種類
 * @returns 文言
 */
export function fieldErrorMessageOf(code: string): string {
  return isKey(fieldErrorMessages, code) ? fieldErrorMessages[code] : fieldErrorMessages.invalid_value;
}

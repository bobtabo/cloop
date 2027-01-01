/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// アプリケーションのエラー（#33「例外の分け方」）
// Domain・Application は HTTP を知らないエラーを、エラーの値（code）を持たせて投げる
// HTTP のステータスへの変換は、Presentation の共通のエラーハンドラーだけで行う

/**
 * エラーの種類。
 * HTTP のステータスはここから決める（presentation/middleware/error-handler）。
 */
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
  | 'duplicated_request'
  | 'already_decided'
  | 'invalid_status'
  | 'self_operation'
  | 'last_administrator'
  | 'maintenance_overlap';

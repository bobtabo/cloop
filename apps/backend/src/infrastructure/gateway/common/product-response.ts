/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ExternalServiceError } from '../../../errors/external-service-error';

/**
 * 外部の応答の値を、文字列（空は null）にします。
 *
 * @param value - 値
 * @returns 文字列。
 * 空・文字列でなければ null
 */
export const textOrNull = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : null;

/**
 * 外部の応答の値を、0 以上の整数（円）にします。
 *
 * @param value - 値
 * @returns 価格。
 * 整数でなければ null
 */
export const priceOrNull = (value: unknown): number | null =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 2_147_483_647 ? value : null;

/**
 * 文字（コードポイント）の数で切り詰めます。
 *
 * @param value - 切り詰める文字列
 * @param max - 文字数の上限
 * @returns 切り詰めた文字列
 */
export const truncate = (value: string, max: number): string => [...value].slice(0, max).join('');

/**
 * 応答の形の違い（503）のエラーを作ります。
 *
 * @param service - Service
 * @param reason - 違いの内容
 * @returns 外部サービスのエラー
 */
export const invalidResponse = (service: string, reason: string) =>
  new ExternalServiceError(service, { message: `invalid ${service} response: ${reason}` });

/**
 * 本文を JSON のオブジェクトとして読みます。
 *
 * @param service - Service
 * @param response - 応答
 * @returns 本文のオブジェクト
 * @throws ExternalServiceError JSON のオブジェクトとして読めないとき
 */
export async function readJson(service: string, response: Response): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await response.json();
    if (typeof body === 'object' && body !== null) return body as Record<string, unknown>;
  } catch {
    // 下で 503 にする
  }
  throw invalidResponse(service, 'body is not a JSON object');
}

/** item_products の列の長さ（external_id・product_name・shop_name・url）。 */
export const PRODUCT_COLUMN_LENGTHS = { externalId: 255, productName: 255, shopName: 100, url: 2048 } as const;

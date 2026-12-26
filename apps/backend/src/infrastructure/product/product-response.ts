import { ExternalServiceError } from '../../domain/error';

/** 外部の応答の値を、文字列（空は null）にする。 */
export const textOrNull = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : null;

/** 外部の応答の値を、0 以上の整数（円）にする。 */
export const priceOrNull = (value: unknown): number | null =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 2_147_483_647 ? value : null;

/** 文字（コードポイント）の数で切り詰める。 */
export const truncate = (value: string, max: number): string => [...value].slice(0, max).join('');

/** 応答の形の違い（503）。 */
export const invalidResponse = (service: string, reason: string) =>
  new ExternalServiceError(service, { message: `invalid ${service} response: ${reason}` });

/** 本文を JSON として読む。読めなければ 503。 */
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

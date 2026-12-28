/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * MySQL のエラー（mysql2 が投げるもの）。
 * Drizzle は原因（cause）に包むことがある。
 */
type MysqlError = { code?: string; errno?: number };

/**
 * 例外（原因の連なりを含む）から、MySQL のエラーを探します。
 *
 * @param error - エラー
 * @returns MySQL のエラー。
 * 無ければ null
 */
const findMysqlError = (error: unknown): MysqlError | null => {
  let current: unknown = error;
  for (let depth = 0; current && depth < 5; depth += 1) {
    if (typeof current === 'object' && 'errno' in current) return current as MysqlError;
    current = (current as { cause?: unknown }).cause;
  }
  return null;
};

/**
 * 一意の制約の違反（ER_DUP_ENTRY）かを判定します。
 * 同時の登録の競合を 409 にするときに使います（#33）。
 * DB の制約は最後の守りで、利用者に見せるエラーの判定は、先に業務ルールで行います。
 *
 * @param error - エラー
 * @returns 一意の制約の違反なら true
 */
export const isDuplicateEntry = (error: unknown): boolean => findMysqlError(error)?.errno === 1062;

/**
 * 外部キーの制約の違反（参照先が無い・ほかのユーザーのものを参照した、ER_NO_REFERENCED_ROW_2）かを判定します。
 *
 * @param error - エラー
 * @returns 外部キーの制約の違反なら true
 */
export const isForeignKeyViolation = (error: unknown): boolean => findMysqlError(error)?.errno === 1452;

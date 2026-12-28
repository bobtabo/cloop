/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { LogFields } from './logger';

/**
 * 例外を、ログに出せる項目にします（error のときはスタックトレースを含めます、#49）。
 *
 * @param error - エラー
 * @returns ログに出せる項目
 */
export function serializeError(error: unknown): LogFields {
  if (error instanceof Error) {
    const fields: LogFields = { name: error.name, message: error.message, stack: error.stack };
    if (error.cause !== undefined) fields.cause = serializeError(error.cause);
    return fields;
  }
  return { value: String(error) };
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ExternalServiceError } from './external-service-error';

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

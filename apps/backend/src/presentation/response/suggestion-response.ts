/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { SuggestionSetDetail } from '../../domain/suggestion';
import { toSnakeCase } from '../../support/mappers/case';

/**
 * コーディネート提案の応答（値 → API の形）を作るクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SuggestionResponse {
  /**
   * 提案結果（OpenAPI の SuggestionSet）の応答を作ります。
   *
   * @param detail - 提案結果
   * @returns 提案結果の応答の本文
   */
  static set(detail: SuggestionSetDetail) {
    return toSnakeCase(detail);
  }
}

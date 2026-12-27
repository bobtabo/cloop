/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// AI の呼び出し（#35「Gemini API 連携」）。用途ごとのインタフェースにし、Gemini 固有の型を Application 層に出さない。
// 実装は Infrastructure 層（Gemini API・テストとローカル用の偽物）。

import type { SuggestionInput } from '../suggestion-input';

/**
 * AI コーディネート提案のインターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface OutfitSuggester {
  /**
   * 提案の情報を AI に送り、全身のコーディネートの案とカテゴリーごとの候補を返します。
   *
   * 応答は AI が返した JSON のまま返します（形は parseSuggestion が確かめます）。
   * `{ outfits: [{ item_ids: [アイテム ID], reason }], candidates: [{ category, item_ids: [アイテム ID] }] }`
   *
   * @param input - 提案・再提案の情報
   * @returns AI の応答の JSON
   * @throws ExternalServiceError 呼び出しに失敗したとき・レート制限・タイムアウト
   */
  suggest(input: SuggestionInput): Promise<unknown>;
}

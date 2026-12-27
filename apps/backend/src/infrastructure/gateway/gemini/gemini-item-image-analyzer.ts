/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ItemImageAnalyzer } from '../../../domain/item-analysis/gateway/item-image-analyzer';
import type { GeminiClient } from './gemini-client';
import { ITEM_ANALYSIS_INSTRUCTION, ITEM_ANALYSIS_PROMPT_VERSION, ITEM_ANALYSIS_SCHEMA } from './prompts/item-analysis';

/**
 * 画像解析を Gemini API で行うクラスです（すべての画像をまとめて 1 回で送ります。#35）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class GeminiItemImageAnalyzer implements ItemImageAnalyzer {
  /**
   * コンストラクタです。
   *
   * @param client - Gemini API のクライアント
   */
  constructor(private readonly client: GeminiClient) {}

  /**
   * {@inheritDoc ItemImageAnalyzer.analyze}
   */
  analyze(images: readonly Uint8Array[]): Promise<unknown> {
    return this.client.generateJson({
      purpose: 'item_analysis',
      promptVersion: ITEM_ANALYSIS_PROMPT_VERSION,
      instruction: ITEM_ANALYSIS_INSTRUCTION,
      // 画像の前に番号を書き、応答の image と対応させる
      parts: images.flatMap((image, index) => [{ text: `画像 ${index}` }, { image }]),
      schema: ITEM_ANALYSIS_SCHEMA,
    });
  }
}

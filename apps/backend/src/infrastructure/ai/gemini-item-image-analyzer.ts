import type { ItemImageAnalyzer } from '../../domain/item-analysis/gateway/item-image-analyzer';
import type { GeminiClient } from './gemini-client';
import { ITEM_ANALYSIS_INSTRUCTION, ITEM_ANALYSIS_PROMPT_VERSION, ITEM_ANALYSIS_SCHEMA } from './prompts/item-analysis';

/** 画像解析を Gemini API で行う（すべての画像をまとめて 1 回で送る。#35）。 */
export class GeminiItemImageAnalyzer implements ItemImageAnalyzer {
  constructor(private readonly client: GeminiClient) {}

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

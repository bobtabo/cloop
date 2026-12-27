/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { OutfitSuggester } from '../../../domain/suggestion/gateway/outfit-suggester';
import type { SuggestionInput } from '../../../domain/suggestion';
import { toSnakeCase } from '../../../support/mappers/case';
import type { GeminiClient } from './gemini-client';
import { SUGGESTION_INSTRUCTION, SUGGESTION_PROMPT_VERSION, SUGGESTION_SCHEMA } from './prompts/suggestion';

/**
 * コーディネート提案を Gemini API で行うクラスです（提案の情報を JSON にして 1 回で送ります。#35）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class GeminiOutfitSuggester implements OutfitSuggester {
  /**
   * コンストラクタです。
   *
   * @param client - Gemini API のクライアント
   */
  constructor(private readonly client: GeminiClient) {}

  /**
   * {@inheritDoc OutfitSuggester.suggest}
   */
  suggest(input: SuggestionInput): Promise<unknown> {
    return this.client.generateJson({
      purpose: input.regeneration ? 'suggestion_regeneration' : 'suggestion',
      promptVersion: SUGGESTION_PROMPT_VERSION,
      instruction: SUGGESTION_INSTRUCTION,
      parts: [{ text: JSON.stringify(toSnakeCase(input)) }],
      schema: SUGGESTION_SCHEMA,
    });
  }
}

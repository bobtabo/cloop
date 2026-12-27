/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it, vi } from 'vitest';

import { ExternalServiceError } from '../../../../src/errors/external-service-error';
import { InvalidAiOutputError } from '../../../../src/errors/invalid-ai-output-error';
import { captureLogger } from '../../../helpers/test-helpers';
import type { ExternalFetch } from '../../../../src/infrastructure/gateway/common/external-fetch';
import { GeminiClient } from '../../../../src/infrastructure/gateway/gemini/gemini-client';
import { GeminiRequestError } from '../../../../src/infrastructure/gateway/gemini/gemini-request-error';
import { GeminiItemImageAnalyzer } from '../../../../src/infrastructure/gateway/gemini/gemini-item-image-analyzer';
import { ITEM_ANALYSIS_PROMPT_VERSION } from '../../../../src/infrastructure/gateway/gemini/prompts/item-analysis';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const answer = (text: string, finishReason = 'STOP') => ({
  candidates: [{ content: { parts: [{ text }] }, finishReason }],
  usageMetadata: { promptTokenCount: 1200, candidatesTokenCount: 80, totalTokenCount: 1280 },
});

function setup(response: () => Response | Promise<Response>) {
  const { logger, lines } = captureLogger();
  const fetch = vi.fn<ExternalFetch>(() => Promise.resolve(response()));
  const client = new GeminiClient(
    { fetch, logger },
    { apiKey: 'secret-key', model: 'gemini-test-flash', timeoutMs: 1000 },
  );
  return { client, fetch, lines, analyzer: new GeminiItemImageAnalyzer(client) };
}

describe('Gemini API の画像解析', () => {
  it('画像を番号付きでまとめて送り、構造化出力の JSON を返す', async () => {
    const { analyzer, fetch } = setup(() => json(200, answer('{"items":[]}')));
    expect(await analyzer.analyze([Uint8Array.of(1, 2, 3), Uint8Array.of(4)])).toEqual({ items: [] });

    const [url, init, options] = fetch.mock.calls[0]!;
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-test-flash:generateContent');
    expect(options).toEqual({ service: 'gemini', timeoutMs: 1000 });
    // API キーはヘッダーで送る（URL に載せない）
    expect(new Headers(init.headers).get('x-goog-api-key')).toBe('secret-key');
    const body = JSON.parse(init.body as string) as {
      contents: { parts: unknown[] }[];
      generationConfig: { responseMimeType: string; responseJsonSchema: { required: string[] } };
      systemInstruction: { parts: { text: string }[] };
    };
    expect(body.contents[0]!.parts).toEqual([
      { text: '画像 0' },
      { inlineData: { mimeType: 'image/jpeg', data: 'AQID' } },
      { text: '画像 1' },
      { inlineData: { mimeType: 'image/jpeg', data: 'BA==' } },
    ]);
    expect(body.generationConfig.responseMimeType).toBe('application/json');
    expect(body.generationConfig.responseJsonSchema.required).toEqual(['items']);
    expect(body.systemInstruction.parts[0]!.text).toContain('box_2d');
  });

  it('用途・プロンプトの版・モデル・トークン数をログに出す（画像・応答の中身・API キーは出さない）', async () => {
    const { analyzer, lines } = setup(() => json(200, answer('{"items":[]}')));
    await analyzer.analyze([Uint8Array.of(1)]);
    const line = lines.find((entry) => entry.message === 'ai_call');
    expect(line).toMatchObject({
      service: 'gemini',
      purpose: 'item_analysis',
      prompt_version: ITEM_ANALYSIS_PROMPT_VERSION,
      model: 'gemini-test-flash',
      prompt_tokens: 1200,
      output_tokens: 80,
      total_tokens: 1280,
    });
    expect(JSON.stringify(lines)).not.toContain('secret-key');
    expect(JSON.stringify(lines)).not.toContain('AQ==');
  });

  it('JSON として読めない・途中で切れた応答は InvalidAiOutputError（生成し直す）', async () => {
    await expect(setup(() => json(200, answer('{"items":['))).client.generateJson(request())).rejects.toBeInstanceOf(
      InvalidAiOutputError,
    );
    await expect(
      setup(() => json(200, answer('{"items":[', 'MAX_TOKENS'))).client.generateJson(request()),
    ).rejects.toBeInstanceOf(InvalidAiOutputError);
  });

  it('リクエストの誤り・認証の誤り・安全性による拒否は、再試行しない GeminiRequestError', async () => {
    for (const status of [400, 403, 404]) {
      const error = await setup(() => json(status, { error: { message: 'bad' } }))
        .client.generateJson(request())
        .catch((caught: unknown) => caught);
      expect(error).toBeInstanceOf(GeminiRequestError);
      expect(error).not.toBeInstanceOf(ExternalServiceError);
    }
    await expect(
      setup(() => json(200, { promptFeedback: { blockReason: 'SAFETY' } })).client.generateJson(request()),
    ).rejects.toBeInstanceOf(GeminiRequestError);
    await expect(setup(() => json(200, answer('', 'SAFETY'))).client.generateJson(request())).rejects.toBeInstanceOf(
      GeminiRequestError,
    );
  });
});

const request = () => ({ purpose: 'test', promptVersion: 'test/1', instruction: 'x', parts: [], schema: {} });

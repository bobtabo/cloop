/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Logger } from '../../support/logging/logger';
import { InvalidAiOutputError } from '../../domain/error';
import type { ExternalFetch } from '../external/external-fetch';

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';

/** Gemini API の設定（モデル名はコードに書かず、環境変数で決める。#35）。 */
export type GeminiOptions = { apiKey: string; model: string; timeoutMs: number };

/** 送る内容の部品（文字・画像）。 */
export type GeminiPart = { text: string } | { image: Uint8Array };

/** 呼び出しの用途とプロンプトの版（ログに出す。#35「プロンプトのバージョン管理」）。 */
export type GeminiRequest = {
  purpose: string;
  promptVersion: string;
  /** システムの指示（プロンプトのファイルの本文）。 */
  instruction: string;
  parts: readonly GeminiPart[];
  /** 応答の JSON Schema（構造化出力）。 */
  schema: Record<string, unknown>;
};

/**
 * 再試行しても変わらない失敗（API キー・モデル名・リクエストの誤り、安全性による拒否）のエラークラスです。ジョブはすぐに失敗にします。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class GeminiRequestError extends Error {
  /**
   * コンストラクタです。
   *
   * @param message - エラーの説明
   */
  constructor(message: string) {
    super(message);
    this.name = 'GeminiRequestError';
  }
}

type GenerateContentResponse = {
  candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; totalTokenCount?: number };
};

/**
 * バイト列を Base64 の文字列にします。
 *
 * @param data - バイト列
 * @returns Base64 の文字列
 */
const toBase64 = (data: Uint8Array) => Buffer.from(data.buffer, data.byteOffset, data.byteLength).toString('base64');

/**
 * プロンプトの部品を、Gemini API のリクエストの形にします。
 *
 * @param part - テキストか画像の部品
 * @returns リクエストの部品
 */
const toRequestPart = (part: GeminiPart) =>
  'text' in part ? { text: part.text } : { inlineData: { mimeType: 'image/jpeg', data: toBase64(part.image) } };

/**
 * Gemini API（generateContent）を、構造化出力（JSON Schema を指定した JSON）で呼ぶクライアントクラスです（#35）。
 *
 * - 呼び出しの失敗・5xx・タイムアウトは ExternalServiceError、429 は ExternalServiceError（レート制限）にします。再試行は SQS に任せます（ここでは再試行しません）
 * - JSON として読めない・途中で切れた応答は InvalidAiOutputError（一時的な失敗。生成し直す）にします
 * - 400・401・403・404 と、安全性による拒否は GeminiRequestError（再試行しない）にします
 * - 用途・プロンプトの版・モデル・トークン数をログに出します（コストを追えるようにします。#49）。画像・プロンプト・応答の中身は出しません
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class GeminiClient {
  /**
   * コンストラクタです。
   *
   * @param deps - 外部 API の呼び出し・ロガー
   * @param options - API キー・モデル名・タイムアウト
   */
  constructor(
    private readonly deps: { fetch: ExternalFetch; logger: Logger },
    private readonly options: GeminiOptions,
  ) {}

  /**
   * プロンプトを送り、構造化出力の JSON を受け取ります。
   *
   * @param request - 用途・プロンプトの版・部品・JSON Schema
   * @returns 応答の JSON
   * @throws ExternalServiceError 呼び出しの失敗・5xx・タイムアウト・レート制限
   * @throws InvalidAiOutputError JSON として読めない・途中で切れた応答
   * @throws GeminiRequestError リクエストの誤り・安全性による拒否
   */
  async generateJson(request: GeminiRequest): Promise<unknown> {
    const { deps, options } = this;
    const response = await deps.fetch(
      `${ENDPOINT}/${encodeURIComponent(options.model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': options.apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: request.instruction }] },
          contents: [{ role: 'user', parts: request.parts.map(toRequestPart) }],
          generationConfig: { responseMimeType: 'application/json', responseJsonSchema: request.schema },
        }),
      },
      { service: 'gemini', timeoutMs: options.timeoutMs },
    );
    if (!response.ok) {
      // 本文には入力の一部が含まれることがあるため、ログには出さない
      throw new GeminiRequestError(`Gemini API responded ${response.status}`);
    }
    const body = (await response.json().catch(() => null)) as GenerateContentResponse | null;
    const usage = body?.usageMetadata;
    const candidate = body?.candidates?.[0];
    deps.logger.info('ai_call', {
      service: 'gemini',
      purpose: request.purpose,
      prompt_version: request.promptVersion,
      model: options.model,
      finish_reason: candidate?.finishReason ?? null,
      prompt_tokens: usage?.promptTokenCount ?? null,
      output_tokens: usage?.candidatesTokenCount ?? null,
      total_tokens: usage?.totalTokenCount ?? null,
    });
    if (body?.promptFeedback?.blockReason) {
      throw new GeminiRequestError(`Gemini API blocked the prompt: ${body.promptFeedback.blockReason}`);
    }
    if (candidate?.finishReason && candidate.finishReason !== 'STOP' && candidate.finishReason !== 'MAX_TOKENS') {
      throw new GeminiRequestError(`Gemini API stopped: ${candidate.finishReason}`);
    }
    const text = (candidate?.content?.parts ?? []).map((part) => part.text ?? '').join('');
    try {
      return JSON.parse(text) as unknown;
    } catch {
      // 出力の上限で途中まで（MAX_TOKENS）・形の崩れた JSON は、生成し直せば通ることがある
      throw new InvalidAiOutputError(`JSON として読めません（finish_reason: ${candidate?.finishReason ?? 'none'}）`);
    }
  }
}

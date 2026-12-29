/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Logger } from '../../../support/logging/logger';
import { ExternalServiceError } from '../../../errors/external-service-error';

/** 外部 API の呼び出しの設定。 */
export type ExternalFetchOptions = {
  /** 呼び出し先の名前（ログに出す、例：auth_server・gemini・rakuten・open_meteo）。 */
  service: string;
  /**
   * 1 回の呼び出しのタイムアウト（ミリ秒）。
   * 同期の API では API Gateway の 29 秒に収める（#33）。
   */
  timeoutMs: number;
  /**
   * 一時的な失敗（通信の失敗・タイムアウト・5xx）のときに再試行する回数。
   * 既定は 0。
   */
  retries?: number;
  /**
   * 再試行の間隔（ミリ秒）。
   * 回ごとに倍にする。
   * 既定は 200。
   */
  retryDelayMs?: number;
  /** ログで値を伏せるクエリパラメーター（API キーなどの秘密情報、#49）。 */
  secretQueryParams?: readonly string[];
  /**
   * ログで URL のパスを伏せるか（パスに秘密情報を含む URL、Slack の返信の URL など）。
   * 既定は false。
   */
  secretPath?: boolean;
  /**
   * 再試行を含む、毎回の呼び出しの前に待つ処理（呼び出しの間隔の管理など）。
   * 投げた例外（429 など）は、そのまま呼び出し側に返す。
   */
  beforeAttempt?: () => Promise<void>;
};

/**
 * 外部 API の呼び出しの結果。
 * 4xx は呼び出し側が判断する（429 を除く）。
 */
export type ExternalFetch = (
  input: string | URL,
  init: RequestInit,
  options: ExternalFetchOptions,
) => Promise<Response>;

/** 本文を持てないステータス（Response に本文を渡すと例外になる）。 */
const NULL_BODY_STATUSES: ReadonlySet<number> = new Set([204, 205, 304]);

/**
 * 指定した時間だけ待ちます。
 *
 * @param ms - 待つ時間（ミリ秒）
 * @returns 待ち終わったら解決する Promise
 */
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * ログに出す URL を作ります。
 * 秘密情報のクエリパラメーターは伏せます（#49）。
 * パスに秘密情報を含む URL は、パスとクエリを伏せます。
 *
 * @param input - 呼び出す URL
 * @param secretQueryParams - 伏せるクエリパラメーター
 * @param secretPath - パスを伏せるか
 * @returns ログに出す URL
 */
export function urlForLog(input: string | URL, secretQueryParams: readonly string[] = [], secretPath = false): string {
  const url = new URL(input);
  if (secretPath) {
    url.pathname = '/***';
    url.search = '';
  }
  for (const name of secretQueryParams) {
    if (url.searchParams.has(name)) url.searchParams.set(name, '***');
  }
  return url.toString();
}

/**
 * 外部 API を呼ぶ関数を作ります（#33・#49）。
 * - すべての呼び出しにタイムアウトを設けます
 * - 呼び出し先・メソッド・URL・ステータス・処理時間・再試行の回数をログに出します（成功は info、失敗は warn）
 * - 通信の失敗・タイムアウト・5xx は、再試行の回数を超えたら ExternalServiceError（503）にします
 * - 429 は ExternalServiceError（429）にします（再試行しません）
 * - そのほかの応答（2xx・4xx）は、本文をタイムアウトの中で読み切ってから返します
 *
 * @param logger - ロガー
 * @param fetchImpl - 使う fetch（テストで差し替える）
 * @returns 外部 API を呼ぶ関数
 */
export function createExternalFetch(logger: Logger, fetchImpl: typeof fetch = globalThis.fetch): ExternalFetch {
  return async (input, init, options) => {
    const retries = options.retries ?? 0;
    const delay = options.retryDelayMs ?? 200;
    const method = (init.method ?? 'GET').toUpperCase();
    const url = urlForLog(input, options.secretQueryParams, options.secretPath);

    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      if (attempt > 0) await sleep(delay * 2 ** (attempt - 1));
      await options.beforeAttempt?.();
      const started = performance.now();
      const fields = { service: options.service, method, url, retries: attempt };
      try {
        const response = await fetchImpl(input, { ...init, signal: AbortSignal.timeout(options.timeoutMs) });
        const durationMs = Math.round(performance.now() - started);
        if (response.status === 429) {
          logger.warn('external_api', { ...fields, status: 429, duration_ms: durationMs });
          throw new ExternalServiceError(options.service, { rateLimited: true });
        }
        if (response.status >= 500) {
          logger.warn('external_api', { ...fields, status: response.status, duration_ms: durationMs });
          lastError = new Error(`${options.service} responded ${response.status}`);
          continue;
        }
        // 本文もタイムアウトの中で読み切る（本文の途中で止まる応答も、タイムアウト・再試行・503 の対象にする）
        const body = await response.arrayBuffer();
        logger.info('external_api', {
          ...fields,
          status: response.status,
          duration_ms: Math.round(performance.now() - started),
        });
        return new Response(NULL_BODY_STATUSES.has(response.status) ? null : body, {
          status: response.status,
          statusText: response.statusText,
          headers: response.headers,
        });
      } catch (error) {
        if (error instanceof ExternalServiceError) throw error;
        const durationMs = Math.round(performance.now() - started);
        const timeout = error instanceof DOMException && error.name === 'TimeoutError';
        logger.warn('external_api', {
          ...fields,
          status: null,
          duration_ms: durationMs,
          failure: timeout ? 'timeout' : 'network',
          error,
        });
        lastError = error;
      }
    }
    throw new ExternalServiceError(options.service, { cause: lastError });
  };
}

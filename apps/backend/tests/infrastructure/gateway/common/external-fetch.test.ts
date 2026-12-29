/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it, vi } from 'vitest';

import { ExternalServiceError } from '../../../../src/errors/external-service-error';
import { captureLogger } from '../../../helpers/test-helpers';
import { createExternalFetch, urlForLog } from '../../../../src/infrastructure/gateway/common/external-fetch';

const options = { service: 'open_meteo', timeoutMs: 1000, retryDelayMs: 1 };

describe('createExternalFetch', () => {
  it('呼び出し先・ステータス・処理時間・再試行の回数をログに出す', async () => {
    const { logger, lines } = captureLogger();
    const fetchImpl = vi.fn(() => Promise.resolve(new Response('{}', { status: 200 })));
    const call = createExternalFetch(logger, fetchImpl);
    const res = await call('https://api.example.test/forecast?lat=1', {}, options);
    expect(res.status).toBe(200);
    expect(lines[0]).toMatchObject({
      level: 'info',
      message: 'external_api',
      service: 'open_meteo',
      method: 'GET',
      url: 'https://api.example.test/forecast?lat=1',
      status: 200,
      retries: 0,
      duration_ms: expect.any(Number),
    });
  });

  it('5xx・通信の失敗は再試行し、回数を超えたら ExternalServiceError（503）', async () => {
    const { logger, lines } = captureLogger();
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 502 }))
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(new Response('', { status: 503 }));
    const call = createExternalFetch(logger, fetchImpl);
    const error = await call('https://api.example.test/', {}, { ...options, retries: 2 }).catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(ExternalServiceError);
    expect((error as ExternalServiceError).code).toBe('service_unavailable');
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(lines.map((line) => [line.level, line.status, line.retries])).toEqual([
      ['warn', 502, 0],
      ['warn', null, 1],
      ['warn', 503, 2],
    ]);
  });

  it('再試行で成功すれば、その応答を返す', async () => {
    const { logger } = captureLogger();
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 500 }))
      .mockResolvedValueOnce(new Response('ok', { status: 200 }));
    const res = await createExternalFetch(logger, fetchImpl)(
      'https://api.example.test/',
      {},
      { ...options, retries: 1 },
    );
    expect(await res.text()).toBe('ok');
  });

  it('再試行を含む毎回の呼び出しの前に beforeAttempt を待ち、その例外はそのまま返す', async () => {
    const { logger } = captureLogger();
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 500 }))
      .mockResolvedValueOnce(new Response('ok', { status: 200 }));
    const beforeAttempt = vi.fn(() => Promise.resolve());
    await createExternalFetch(logger, fetchImpl)(
      'https://api.example.test/',
      {},
      { ...options, retries: 1, beforeAttempt },
    );
    expect(beforeAttempt).toHaveBeenCalledTimes(2);

    const limited = new ExternalServiceError('rakuten', { rateLimited: true });
    const failing = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 500 }))
      .mockResolvedValueOnce(new Response('ok', { status: 200 }));
    const paced = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(limited);
    await expect(
      createExternalFetch(logger, failing)(
        'https://api.example.test/',
        {},
        { ...options, retries: 1, beforeAttempt: paced },
      ),
    ).rejects.toBe(limited);
    expect(failing).toHaveBeenCalledTimes(1);
  });

  it('429 は再試行せず、ExternalServiceError（429）', async () => {
    const { logger } = captureLogger();
    const fetchImpl = vi.fn(() => Promise.resolve(new Response('', { status: 429 })));
    const error = await createExternalFetch(logger, fetchImpl)(
      'https://api.example.test/',
      {},
      { ...options, retries: 3 },
    ).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ kind: 'rate_limited', code: 'too_many_requests' });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('4xx はそのまま返す（呼び出し側が判断する）', async () => {
    const { logger } = captureLogger();
    const fetchImpl = vi.fn(() => Promise.resolve(new Response('', { status: 404 })));
    const res = await createExternalFetch(logger, fetchImpl)('https://api.example.test/', {}, options);
    expect(res.status).toBe(404);
  });

  it('タイムアウトを設け、超えたら失敗にする', async () => {
    const { logger, lines } = captureLogger();
    const fetchImpl = vi.fn(
      (_input: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
        }),
    );
    const error = await createExternalFetch(logger, fetchImpl)(
      'https://api.example.test/',
      {},
      { ...options, timeoutMs: 10 },
    ).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ExternalServiceError);
    expect(lines[0]).toMatchObject({ failure: 'timeout' });
  });
});

describe('本文の読み込み', () => {
  it('本文の途中で止まる応答も、タイムアウト・再試行の対象にし、最後は ExternalServiceError（503）', async () => {
    const { logger, lines } = captureLogger();
    const stalled = (signal?: AbortSignal | null) =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('{"partial":'));
            signal?.addEventListener('abort', () => controller.error(signal.reason));
          },
        }),
        { status: 200 },
      );
    const fetchImpl = vi.fn((_input: string | URL | Request, init?: RequestInit) =>
      Promise.resolve(stalled(init?.signal)),
    );
    const error = await createExternalFetch(logger, fetchImpl)(
      'https://api.example.test/',
      {},
      { ...options, timeoutMs: 10, retries: 1 },
    ).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ExternalServiceError);
    expect((error as ExternalServiceError).code).toBe('service_unavailable');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(lines.map((line) => [line.level, line.failure])).toEqual([
      ['warn', 'timeout'],
      ['warn', 'timeout'],
    ]);
  });

  it.each([204, 205, 304])('本文の無い応答（%i）も、そのまま返す', async (status) => {
    const { logger } = captureLogger();
    const fetchImpl = vi.fn(() => Promise.resolve(new Response(null, { status })));
    const res = await createExternalFetch(logger, fetchImpl)(
      'https://api.example.test/',
      {},
      { ...options, retries: 2 },
    );
    expect(res.status).toBe(status);
    expect(res.body).toBeNull();
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('読み切った本文を、呼び出し側でそのまま読める', async () => {
    const { logger } = captureLogger();
    const fetchImpl = vi.fn(() =>
      Promise.resolve(new Response('{"ok":true}', { status: 200, headers: { 'Content-Type': 'application/json' } })),
    );
    const res = await createExternalFetch(logger, fetchImpl)('https://api.example.test/', {}, options);
    expect(res.headers.get('Content-Type')).toBe('application/json');
    expect(await res.json()).toEqual({ ok: true });
  });
});

describe('urlForLog', () => {
  it('秘密情報のクエリパラメーターを伏せる（トークンはそのまま）', () => {
    expect(
      urlForLog('https://app.rakuten.example.test/search?applicationId=secret&keyword=knit&token=abc', [
        'applicationId',
      ]),
    ).toBe('https://app.rakuten.example.test/search?applicationId=***&keyword=knit&token=abc');
  });

  it('パスに秘密情報を含む URL は、パスとクエリを伏せる', () => {
    expect(urlForLog('https://hooks.slack.com/actions/T1/123/secret?x=1', [], true)).toBe(
      'https://hooks.slack.com/***',
    );
  });
});

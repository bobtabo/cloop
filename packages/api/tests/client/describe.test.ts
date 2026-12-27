/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it, vi } from 'vitest';

import { toApiError } from '../../src/client/errors';

import { describeApiError, isRetryable } from '../../src/client/describe';
import { readWithRetry } from '../../src/client/retry';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('describeApiError', () => {
  it.each([
    [toApiError(400, { message: 'region_not_set' }), 'settings'],
    [toApiError(400, { message: 'image_not_found' }), 'reselectImage'],
    [toApiError(409, { message: 'version_conflict' }), 'reload'],
    [toApiError(401, {}), 'login'],
    [toApiError(404, {}), 'back'],
    [toApiError(500, {}), 'retry'],
    [toApiError(503, { message: 'service_unavailable' }), 'retry'],
    [toApiError(0, undefined), 'retry'],
    [toApiError(429, {}), 'none'],
    [toApiError(409, { message: 'last_provider' }), 'none'],
  ] as const)('%o は %s を案内する', (error, action) => {
    expect(describeApiError(error).action).toBe(action);
  });

  it('文言はエラーの値ごとの文言にする', () => {
    expect(describeApiError(toApiError(404, { message: 'product_not_found' })).message).toBe(
      '該当する商品が見つかりませんでした。',
    );
    expect(describeApiError(toApiError(0, undefined)).message).toContain('通信できませんでした');
  });

  it('再試行で直る見込みがあるのは、通信の失敗と 5xx だけ', () => {
    expect(isRetryable(toApiError(0, undefined))).toBe(true);
    expect(isRetryable(toApiError(502, {}))).toBe(true);
    expect(isRetryable(toApiError(429, {}))).toBe(false);
    expect(isRetryable(toApiError(400, {}))).toBe(false);
  });
});

describe('readWithRetry', () => {
  const sleep = vi.fn(async () => undefined);

  it('成功したらデータを返す', async () => {
    const outcome = await readWithRetry(async () => ({ data: { id: 1 }, response: json(200, { id: 1 }) }), { sleep });
    expect(outcome).toEqual({ ok: true, data: { id: 1 } });
    expect(sleep).not.toHaveBeenCalled();
  });

  it('5xx・通信の失敗は、待つ時間を倍にしながら再試行する', async () => {
    const read = vi
      .fn()
      .mockResolvedValueOnce({ error: { message: 'internal_server_error' }, response: json(500, {}) })
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce({ data: [1], response: json(200, [1]) });
    const outcome = await readWithRetry(read, { sleep, delayMs: 100 });
    expect(outcome).toEqual({ ok: true, data: [1] });
    expect(read).toHaveBeenCalledTimes(3);
    expect(sleep.mock.calls).toEqual([[100], [200]]);
  });

  it('回数を超えたら最後のエラーを返す', async () => {
    const read = vi.fn().mockResolvedValue({ error: { message: 'service_unavailable' }, response: json(503, {}) });
    const outcome = await readWithRetry(read, { sleep, retries: 2 });
    expect(outcome).toEqual({ ok: false, error: { status: 503, message: 'service_unavailable', errors: [] } });
    expect(read).toHaveBeenCalledTimes(3);
  });

  it('4xx は再試行しない', async () => {
    const read = vi.fn().mockResolvedValue({ error: { message: 'not_found' }, response: json(404, {}) });
    const outcome = await readWithRetry(read, { sleep });
    expect(outcome.ok).toBe(false);
    expect(read).toHaveBeenCalledTimes(1);
  });
});

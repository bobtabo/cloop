/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { BadRequestError } from './support/errors/bad-request-error';
import { BusinessRuleError } from './support/errors/business-rule-error';
import { ConflictError } from './support/errors/conflict-error';
import { ExternalServiceError } from './support/errors/external-service-error';
import { ForbiddenError } from './support/errors/forbidden-error';
import { NotFoundError } from './support/errors/not-found-error';
import { RateLimitError } from './support/errors/rate-limit-error';
import { UnauthenticatedError } from './support/errors/unauthenticated-error';
import { ValidationError } from './support/errors/validation-error';
import { fakeAuth, testApp } from './test/helpers';

describe('GET /api/health', () => {
  it('200 と status: ok を返し、リクエスト ID・セキュリティヘッダーを付ける', async () => {
    const { app, lines } = testApp();
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
    expect(res.headers.get('X-Request-Id')).toBe('req-test');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('X-Frame-Options')).toBe('DENY');
    expect(res.headers.get('Content-Security-Policy')).toContain("default-src 'none'");
    expect(res.headers.get('Strict-Transport-Security')).toContain('max-age=');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(lines).toContainEqual(
      expect.objectContaining({
        level: 'info',
        message: 'access',
        method: 'GET',
        route: '/api/health',
        status: 200,
        request_id: 'req-test',
        env: 'test',
      }),
    );
  });

  it('Lambda では API Gateway のリクエスト ID を使い、クライアントの送った ID は使わない', async () => {
    const { app } = testApp();
    const res = await app.request(
      '/api/health',
      { headers: { 'X-Request-Id': 'forged' } },
      { requestContext: { requestId: 'apigw-123' } },
    );
    expect(res.headers.get('X-Request-Id')).toBe('apigw-123');
  });
});

describe('共通のエラーハンドラー', () => {
  const cases = [
    [
      new ValidationError([{ field: 'name', code: 'required' }]),
      400,
      { message: 'validation_error', errors: [{ field: 'name', code: 'required' }] },
      'info',
    ],
    [new BadRequestError(), 400, { message: 'bad_request' }, 'info'],
    [new BusinessRuleError('date_out_of_range'), 400, { message: 'date_out_of_range' }, 'info'],
    [new NotFoundError(), 404, { message: 'not_found' }, 'info'],
    [new NotFoundError('product_not_found'), 404, { message: 'product_not_found' }, 'info'],
    [new ConflictError('version_conflict'), 409, { message: 'version_conflict' }, 'info'],
    [new UnauthenticatedError('expired'), 401, { message: 'unauthenticated' }, 'warn'],
    [new ForbiddenError('origin_mismatch'), 403, { message: 'forbidden' }, 'warn'],
    [new RateLimitError('suggestion'), 429, { message: 'too_many_requests' }, 'warn'],
    [new ExternalServiceError('open_meteo'), 503, { message: 'service_unavailable' }, 'warn'],
    [new ExternalServiceError('rakuten', { rateLimited: true }), 429, { message: 'too_many_requests' }, 'warn'],
  ] as const;

  it.each(cases)('%s → %i', async (error, status, body, level) => {
    const { app, lines } = testApp();
    app.get('/boom', () => {
      throw error;
    });
    const res = await app.request('/api/boom');
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual(body);
    expect(res.headers.get('X-Request-Id')).toBe('req-test');
    expect(lines).toContainEqual(expect.objectContaining({ message: 'request_failed', level, code: body.message }));
    // アクセスログも残す
    expect(lines).toContainEqual(expect.objectContaining({ message: 'access', status, route: '/api/boom' }));
  });

  it('想定外のエラーは 500 にし、内部の情報を返さず、スタックトレースをログに出す', async () => {
    const { app, lines } = testApp();
    app.get('/boom', () => {
      throw new Error('SELECT * FROM users failed');
    });
    const res = await app.request('/api/boom');
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ message: 'internal_server_error' });
    expect(text).not.toContain('SELECT');
    const log = lines.find((line) => line.message === 'unexpected_error');
    expect(log).toMatchObject({ level: 'error', request_id: 'req-test' });
    expect((log?.error as { stack?: string }).stack).toContain('SELECT * FROM users failed');
  });

  it('定義していないパスは 404（not_found）', async () => {
    const { app } = testApp();
    const res = await app.request('/api/unknown');
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ message: 'not_found' });
  });

  it('ユーザー ID を設定すると、以降のログに user_id が付く', async () => {
    const { app, lines } = testApp();
    app.get('/me', fakeAuth, (c) => {
      c.get('logger').info('in_handler');
      return c.json({ ok: true });
    });
    await app.request('/api/me', { headers: { 'X-Test-User': '42' } });
    expect(lines).toContainEqual(
      expect.objectContaining({ message: 'in_handler', user_id: 42, request_id: 'req-test' }),
    );
    expect(lines).toContainEqual(expect.objectContaining({ message: 'access', user_id: 42 }));
  });
});

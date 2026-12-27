/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { createLogger } from '../../../src/infrastructure/logging/logger';
import { runWithLogContext, setLogContext } from '../../../src/support/logging/log-context';

const collect = (level: 'debug' | 'info' | 'warn' | 'error' = 'debug') => {
  const lines: string[] = [];
  const logger = createLogger({
    level,
    env: 'test',
    sink: (line) => lines.push(line),
    now: () => new Date('2026-12-24T03:00:00.000Z'),
  });
  return { logger, lines, parsed: () => lines.map((line) => JSON.parse(line) as Record<string, unknown>) };
};

describe('createLogger', () => {
  it('JSON 1 行で、共通の項目を出す', () => {
    const { logger, lines, parsed } = collect();
    logger.info('hello', { count: 2 });
    expect(lines).toHaveLength(1);
    expect(lines[0]).not.toContain('\n');
    expect(parsed()[0]).toEqual({
      time: '2026-12-24T03:00:00.000Z',
      level: 'info',
      message: 'hello',
      env: 'test',
      count: 2,
    });
  });

  it('設定したレベルより低いログは出さない', () => {
    const { logger, parsed } = collect('info');
    logger.debug('hidden');
    logger.info('shown');
    logger.error('shown too');
    expect(parsed().map((line) => line.message)).toEqual(['shown', 'shown too']);
  });

  it('文脈のリクエスト ID・ユーザー ID・ジョブ ID を、非同期の続きでも付ける', async () => {
    const { logger, parsed } = collect();
    await runWithLogContext({ requestId: 'req-1' }, async () => {
      await Promise.resolve();
      setLogContext({ userId: 7, jobId: 'job-1' });
      await new Promise((resolve) => setTimeout(resolve, 0));
      logger.info('inside');
    });
    logger.info('outside');
    expect(parsed()[0]).toMatchObject({ request_id: 'req-1', user_id: 7, job_id: 'job-1' });
    expect(parsed()[1]).not.toHaveProperty('request_id');
  });

  it('例外は名前・メッセージ・スタックトレース・原因で出す', () => {
    const { logger, parsed } = collect();
    logger.error('failed', { error: new Error('outer', { cause: new TypeError('inner') }) });
    const error = parsed()[0]?.error as Record<string, unknown>;
    expect(error).toMatchObject({ name: 'Error', message: 'outer', cause: { name: 'TypeError', message: 'inner' } });
    expect(error.stack).toContain('outer');
  });

  it('JSON にできない項目があっても、ログを止めない', () => {
    const { logger, parsed } = collect();
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    logger.warn('circular', { circular });
    expect(parsed()[0]).toMatchObject({ level: 'warn', message: 'circular', log_error: 'unserializable_fields' });
  });
});

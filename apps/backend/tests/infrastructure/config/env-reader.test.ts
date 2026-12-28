/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { EnvReader } from '../../../src/infrastructure/config/env-reader';

describe('EnvReader', () => {
  it('誤りがあっても読み続け、誤りをまとめて集める', () => {
    const reader = new EnvReader({ PORT: '70000', FLAG: 'yes', COUNT: '0' });
    expect(reader.text('NAME')).toBe('');
    expect(reader.port('PORT')).toBe(70000);
    expect(reader.flag('FLAG', true)).toBe(true);
    expect(reader.positiveInt('COUNT', 5)).toBe(5);
    expect(reader.problems).toEqual([
      'NAME がありません',
      'PORT はポート番号（1〜65535）にしてください',
      'FLAG は true か false にしてください',
      'COUNT は 1 以上の整数にしてください',
    ]);
  });

  it('省いた値は既定値にし、誤りにしない', () => {
    const reader = new EnvReader({});
    expect(reader.text('REGION', 'ap-northeast-1')).toBe('ap-northeast-1');
    expect(reader.optional('URL')).toBeNull();
    expect(reader.integer('DB', { min: 0, max: 15 }, 0, 'DB は 0〜15')).toBe(0);
    expect(reader.oneOf('LEVEL', ['debug', 'info'] as const, 'info')).toBe('info');
    expect(reader.problems).toEqual([]);
  });

  it('組は、すべて省くか、すべて指定する', () => {
    const reader = new EnvReader({ A_ID: 'id' });
    expect(reader.group('A', ['A_ID', 'A_SECRET'], false)).toBeNull();
    expect(reader.group('B', ['B_ID', 'B_SECRET'], true)).toBeNull();
    expect(new EnvReader({ C_ID: 'id', C_SECRET: 's' }).group('C', ['C_ID', 'C_SECRET'], true)).toEqual({
      C_ID: 'id',
      C_SECRET: 's',
    });
    expect(reader.problems).toEqual([
      'A_SECRET がありません（Aの設定はすべて指定してください）',
      'B_ID・B_SECRET がありません',
    ]);
  });
});

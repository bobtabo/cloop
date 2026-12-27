/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { fromJstSqlDateTime, toJstSqlDateTime } from '../../../src/infrastructure/model/types';

describe('日本時間の日時の変換', () => {
  it('Date を日本時間の文字列にする（日付をまたぐ）', () => {
    expect(toJstSqlDateTime(new Date('2026-12-24T15:30:45.123Z'))).toBe('2026-12-25 00:30:45');
    expect(toJstSqlDateTime(new Date('2026-12-24T15:30:45.123Z'), 3)).toBe('2026-12-25 00:30:45.123');
  });

  it('日本時間の文字列を Date にする', () => {
    expect(fromJstSqlDateTime('2026-12-25 00:30:45').toISOString()).toBe('2026-12-24T15:30:45.000Z');
    expect(fromJstSqlDateTime('2026-12-25 00:30:45.5').toISOString()).toBe('2026-12-24T15:30:45.500Z');
  });

  it('正しくない日時は受け付けない', () => {
    expect(() => toJstSqlDateTime(new Date('invalid'))).toThrow(RangeError);
  });
});

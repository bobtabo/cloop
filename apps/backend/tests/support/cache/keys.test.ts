/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { userKey } from '../../../src/support/cache/keys';

describe('userKey', () => {
  it('「用途:ユーザー ID:...」にする', () => {
    expect(userKey('idempotency', 1, 'POST', '/api/items/store', 'abc')).toBe(
      'idempotency:1:POST:/api/items/store:abc',
    );
    expect(userKey('rate-limit', 42, 'suggestion')).toBe('rate-limit:42:suggestion');
  });

  it('正しくないユーザー ID は受け付けない（ほかのユーザーのキーと混ざらないように）', () => {
    expect(() => userKey('rate-limit', 0, 'x')).toThrow();
    expect(() => userKey('rate-limit', 1.5, 'x')).toThrow();
    expect(() => userKey('rate-limit', Number.NaN, 'x')).toThrow();
  });
});

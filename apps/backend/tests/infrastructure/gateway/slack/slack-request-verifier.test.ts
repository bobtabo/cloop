/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createHmac } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { SlackRequestVerifier } from '../../../../src/infrastructure/gateway/slack/slack-request-verifier';

const SECRET = 'signing-secret';
const NOW = new Date('2026-06-01T00:00:00Z');
const TIMESTAMP = String(NOW.getTime() / 1000);
const BODY = 'payload=%7B%7D';

const sign = (timestamp: string, body: string, secret = SECRET) =>
  `v0=${createHmac('sha256', secret).update(`v0:${timestamp}:${body}`).digest('hex')}`;

describe('SlackRequestVerifier', () => {
  const verifier = new SlackRequestVerifier(SECRET, () => NOW);

  it('Signing Secret の署名が合うリクエストだけを受け付ける', () => {
    expect(verifier.verify({ body: BODY, timestamp: TIMESTAMP, signature: sign(TIMESTAMP, BODY) })).toBe(true);
    expect(verifier.verify({ body: `${BODY}x`, timestamp: TIMESTAMP, signature: sign(TIMESTAMP, BODY) })).toBe(false);
    expect(verifier.verify({ body: BODY, timestamp: TIMESTAMP, signature: sign(TIMESTAMP, BODY, 'other') })).toBe(
      false,
    );
    expect(verifier.verify({ body: BODY, timestamp: TIMESTAMP, signature: 'v0=short' })).toBe(false);
    expect(verifier.verify({ body: BODY, timestamp: null, signature: sign(TIMESTAMP, BODY) })).toBe(false);
    expect(verifier.verify({ body: BODY, timestamp: TIMESTAMP, signature: null })).toBe(false);
  });

  it('送った日時が 5 分より離れたリクエスト（再送）は受け付けない', () => {
    const old = String(NOW.getTime() / 1000 - 301);
    const recent = String(NOW.getTime() / 1000 - 299);
    expect(verifier.verify({ body: BODY, timestamp: old, signature: sign(old, BODY) })).toBe(false);
    expect(verifier.verify({ body: BODY, timestamp: recent, signature: sign(recent, BODY) })).toBe(true);
    expect(verifier.verify({ body: BODY, timestamp: 'abc', signature: sign('abc', BODY) })).toBe(false);
  });
});

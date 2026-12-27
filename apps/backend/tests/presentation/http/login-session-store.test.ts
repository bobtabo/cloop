/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { MemoryCache } from '../../helpers/auth-fakes';
import { LoginSession } from '../../../src/presentation/http/login-session';
import { LoginSessionStore } from '../../../src/presentation/http/login-session-store';

const DAY_MS = 24 * 60 * 60 * 1000;

describe('LoginSessionStore', () => {
  it('延ばす前にログアウトされたら、ログイン状態を作り直さず 401 にする', async () => {
    const clock = { now: new Date('2026-12-26T10:00:00+09:00') };
    const cache = new MemoryCache(() => clock.now);
    const sessions = new LoginSessionStore(cache, () => clock.now);
    const session = new LoginSession(1, 'jwt-1', 'google');
    await sessions.start(session);
    clock.now = new Date(clock.now.getTime() + 2 * DAY_MS);

    // 読んだ直後に、ほかのリクエストがログアウトした
    const get = cache.get.bind(cache);
    cache.get = async <T>(key: string) => {
      const value = await get<T>(key);
      await sessions.end(session);
      return value;
    };
    await expect(sessions.find(1, 'jwt-1')).rejects.toMatchObject({ reason: 'session_not_found' });
    expect(cache.liveKeys()).toEqual([]);
  });

  it('退会では、すべての端末のログイン状態を消し、ほかのユーザーの分は残す', async () => {
    const cache = new MemoryCache();
    const sessions = new LoginSessionStore(cache, () => new Date());
    await sessions.start(new LoginSession(1, 'jwt-a', 'google'));
    await sessions.start(new LoginSession(1, 'jwt-b', 'line'));
    await sessions.start(new LoginSession(11, 'jwt-c', 'google'));
    await sessions.endAll(1);
    expect(cache.liveKeys()).toEqual([expect.stringMatching(/^session:11:/)]);
  });
});

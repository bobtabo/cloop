import { describe, expect, it } from 'vitest';

import { MemoryStore } from './memory-store';

describe('MemoryStore', () => {
  it('回数を数え、保持期間を過ぎたら数え直す', async () => {
    let now = 0;
    const store = new MemoryStore(() => now);
    expect(await store.hit('k', 60)).toBe(1);
    expect(await store.hit('k', 60)).toBe(2);
    now = 60_000;
    expect(await store.hit('k', 60)).toBe(1);
  });

  it('冪等キー：処理中 → 結果の保持 → 期限切れ・解放', async () => {
    let now = 0;
    const store = new MemoryStore(() => now);
    expect(await store.begin('k', 10)).toEqual({ state: 'started' });
    expect(await store.begin('k', 10)).toEqual({ state: 'processing' });
    const response = { status: 200, contentType: 'application/json', body: '{}' };
    await store.complete('k', response, 100);
    expect(await store.begin('k', 10)).toEqual({ state: 'completed', response });
    now = 100_000;
    expect(await store.begin('k', 10)).toEqual({ state: 'started' });
    await store.release('k');
    expect(await store.begin('k', 10)).toEqual({ state: 'started' });
  });

  it('処理中のまま止まっても、ロックの期間を過ぎたら再試行できる', async () => {
    let now = 0;
    const store = new MemoryStore(() => now);
    await store.begin('k', 10);
    now = 10_000;
    expect(await store.begin('k', 10)).toEqual({ state: 'started' });
  });
});

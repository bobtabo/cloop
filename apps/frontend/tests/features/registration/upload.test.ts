/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

import { uploadImage } from '../../../src/features/registration/lib/upload';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('uploadImage', () => {
  it('署名の項目を先に、画像を最後に入れて、Cookie を付けずに POST する', async () => {
    const fetch = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetch);
    const image = new Blob(['jpeg'], { type: 'image/jpeg' });
    const ok = await uploadImage(
      {
        image_key: 'uploads/1/0.jpg',
        url: 'https://storage.test/upload',
        fields: { key: 'uploads/1/0.jpg', Policy: 'policy' },
        expires_at: '2026-12-27T00:05:00Z',
      },
      image,
    );
    expect(ok).toBe(true);
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://storage.test/upload');
    expect(init).toMatchObject({ method: 'POST', credentials: 'omit' });
    const form = init.body as FormData;
    expect([...form.keys()]).toEqual(['key', 'Policy', 'file']);
    expect((form.get('file') as File).name).toBe('image.jpg');
  });

  it('ストレージが受け付けなければ false を返す', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 403 })),
    );
    const ok = await uploadImage(
      { image_key: 'k', url: 'https://storage.test/upload', fields: {}, expires_at: '2026-12-27T00:05:00Z' },
      new Blob(['jpeg']),
    );
    expect(ok).toBe(false);
  });
});

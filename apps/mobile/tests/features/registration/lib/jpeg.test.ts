/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ImageManipulator } from 'expo-image-manipulator';

import { JPEG_QUALITY, MAX_LONG_EDGE, toJpeg } from '../../../../src/features/registration/lib/jpeg';
import { uploadImage } from '../../../../src/features/registration/lib/upload';

const mockResize = jest.fn();
const mockSave = jest.fn();
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: jest.fn(() => {
      const context = {
        resize: (size: unknown) => {
          mockResize(size);
          return context;
        },
        renderAsync: async () => ({ saveAsync: mockSave, release: jest.fn() }),
        release: jest.fn(),
      };
      return context;
    }),
  },
}));

beforeEach(() => {
  mockSave.mockResolvedValue({ uri: 'file:///out.jpg' });
});

describe('JPEG への変換', () => {
  it('長辺を上限に縮め、JPEG で保存する', async () => {
    await expect(toJpeg({ id: '1', uri: 'file:///a.heic', width: 4032, height: 3024 })).resolves.toBe(
      'file:///out.jpg',
    );
    expect(ImageManipulator.manipulate).toHaveBeenCalledWith('file:///a.heic');
    expect(mockResize).toHaveBeenCalledWith({ width: MAX_LONG_EDGE });
    expect(mockSave).toHaveBeenCalledWith({ format: 'jpeg', compress: JPEG_QUALITY });
  });

  it('縦長の画像は高さを縮め、小さい画像は縮めない', async () => {
    await toJpeg({ id: '1', uri: 'file:///a.jpg', width: 3024, height: 4032 });
    expect(mockResize).toHaveBeenLastCalledWith({ height: MAX_LONG_EDGE });
    mockResize.mockClear();
    await toJpeg({ id: '2', uri: 'file:///b.jpg', width: 1200, height: 900 });
    expect(mockResize).not.toHaveBeenCalled();
  });
});

describe('画像の送信', () => {
  it('署名の項目を先に並べ、ファイルを最後に付けて送る', async () => {
    const fetchMock = jest.fn(async () => new Response(null, { status: 204 }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const upload = {
      image_key: 'tmp/k',
      url: 'https://storage.test/u',
      fields: { key: 'tmp/k', policy: 'p' },
      expires_at: '',
    };
    const append = jest.spyOn(FormData.prototype, 'append');
    await expect(uploadImage(upload, 'file:///out.jpg')).resolves.toBe(true);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://storage.test/u');
    // ログイン状態（Cookie）は送らない
    expect(init).toMatchObject({ method: 'POST', credentials: 'omit' });
    const form = init.body as FormData;
    expect([...form.keys()]).toEqual(['key', 'policy', 'file']);
    // React Native の FormData に、端末のファイルを URI・名前・形式で渡す（テストの FormData は文字にするため、渡した値で確かめる）
    expect(append).toHaveBeenLastCalledWith('file', { uri: 'file:///out.jpg', name: 'image.jpg', type: 'image/jpeg' });
  });

  it('ストレージが受け付けなければ false を返す', async () => {
    globalThis.fetch = jest.fn(async () => new Response(null, { status: 403 })) as unknown as typeof fetch;
    const upload = { image_key: 'tmp/k', url: 'https://storage.test/u', fields: {}, expires_at: '' };
    await expect(uploadImage(upload, 'file:///out.jpg')).resolves.toBe(false);
  });

  it('送れなければ false を返す', async () => {
    globalThis.fetch = jest.fn(async () => {
      throw new TypeError('Network request failed');
    }) as unknown as typeof fetch;
    const upload = { image_key: 'tmp/k', url: 'https://storage.test/u', fields: {}, expires_at: '' };
    await expect(uploadImage(upload, 'file:///out.jpg')).resolves.toBe(false);
  });
});

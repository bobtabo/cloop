import * as SecureStore from 'expo-secure-store';

import { createSecureTokenStore, TOKEN_KEYS } from './secureTokenStore';

const items = (SecureStore as unknown as { __items: Map<string, string> }).__items;

beforeEach(() => items.clear());

describe('createSecureTokenStore', () => {
  it('JWT とリフレッシュトークンを、端末の安全な保存領域に、別の端末に移らない設定で保存する', async () => {
    const store = createSecureTokenStore();
    await store.save({ accessToken: 'jwt-1', refreshToken: 'refresh-1' });
    expect(items.get(TOKEN_KEYS.accessToken)).toBe('jwt-1');
    expect(items.get(TOKEN_KEYS.refreshToken)).toBe('refresh-1');
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(TOKEN_KEYS.accessToken, 'jwt-1', {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    });
  });

  it('起動し直しても、保存したトークンを読める。読んだ値はメモリに持つ', async () => {
    await createSecureTokenStore().save({ accessToken: 'jwt-1', refreshToken: 'refresh-1' });
    jest.mocked(SecureStore.getItemAsync).mockClear();

    const restarted = createSecureTokenStore();
    expect(await restarted.getAccessToken()).toBe('jwt-1');
    expect(await restarted.getRefreshToken()).toBe('refresh-1');
    expect(await restarted.getAccessToken()).toBe('jwt-1');
    expect(SecureStore.getItemAsync).toHaveBeenCalledTimes(2);
  });

  it('消したら、保存領域からもメモリからも消える', async () => {
    const store = createSecureTokenStore();
    await store.save({ accessToken: 'jwt-1', refreshToken: 'refresh-1' });
    await store.clear();
    expect(await store.getAccessToken()).toBeNull();
    expect(await store.getRefreshToken()).toBeNull();
    expect(items.size).toBe(0);
  });

  it('リフレッシュトークンの無いトークンを保存したら、古いリフレッシュトークンを残さない', async () => {
    const store = createSecureTokenStore();
    await store.save({ accessToken: 'jwt-1', refreshToken: 'refresh-1' });
    await store.save({ accessToken: 'jwt-2', refreshToken: null });
    expect(items.has(TOKEN_KEYS.refreshToken)).toBe(false);
    expect(await store.getRefreshToken()).toBeNull();
  });
});

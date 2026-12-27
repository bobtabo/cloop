/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import * as SecureStore from 'expo-secure-store';

import { createSecureTokenStore, TOKEN_KEYS } from '../../../../src/features/auth/api/secureTokenStore';

const items = (SecureStore as unknown as { __items: Map<string, string> }).__items;
const CREDENTIALS = { userId: 1, accessToken: 'jwt-1' };

beforeEach(() => items.clear());

describe('createSecureTokenStore', () => {
  it('ユーザー ID と JWT の組を、端末の安全な保存領域に、別の端末に移らない設定で保存する', async () => {
    const store = createSecureTokenStore();
    await store.save(CREDENTIALS);
    expect(JSON.parse(items.get(TOKEN_KEYS.credentials)!)).toEqual(CREDENTIALS);
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(TOKEN_KEYS.credentials, JSON.stringify(CREDENTIALS), {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    });
  });

  it('起動し直しても、保存した組を読める。読んだ値はメモリに持つ', async () => {
    await createSecureTokenStore().save(CREDENTIALS);
    jest.mocked(SecureStore.getItemAsync).mockClear();

    const restarted = createSecureTokenStore();
    expect(await restarted.get()).toEqual(CREDENTIALS);
    expect(await restarted.get()).toEqual(CREDENTIALS);
    expect(SecureStore.getItemAsync).toHaveBeenCalledTimes(1);
  });

  it('保存した値の形が違えば、無いものとする', async () => {
    for (const raw of ['jwt-1', '{"accessToken":"jwt-1"}', '{"userId":1,"accessToken":""}']) {
      items.set(TOKEN_KEYS.credentials, raw);
      expect(await createSecureTokenStore().get()).toBeNull();
    }
  });

  it('消したら、保存領域からもメモリからも消える', async () => {
    const store = createSecureTokenStore();
    await store.save(CREDENTIALS);
    await store.clear();
    expect(await store.get()).toBeNull();
    expect(items.size).toBe(0);
  });
});

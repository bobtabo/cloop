import type { TokenStore } from '@cloop/api';
import * as SecureStore from 'expo-secure-store';

/** 保存のキー（端末の安全な保存領域の中で、このアプリだけが読める）。 */
export const TOKEN_KEYS = {
  accessToken: 'cloop.accessToken',
} as const;

/**
 * 保存の設定。端末のロックを最初に解除したあとは読めるようにし（バックグラウンドからの通信のため）、
 * 別の端末へのバックアップ・移行には含めない。
 */
const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

/**
 * JWT を、端末の安全な保存領域（iOS の Keychain・Android の Keystore）に持つ（#28）。
 * 読むたびに保存領域を開かないよう、読んだ値はメモリにも持つ。
 */
export function createSecureTokenStore(): TokenStore {
  let cache: { accessToken: string | null } | null = null;

  const load = async () => {
    cache ??= { accessToken: await SecureStore.getItemAsync(TOKEN_KEYS.accessToken, OPTIONS) };
    return cache;
  };

  return {
    getAccessToken: async () => (await load()).accessToken,
    async save(accessToken: string) {
      await SecureStore.setItemAsync(TOKEN_KEYS.accessToken, accessToken, OPTIONS);
      cache = { accessToken };
    },
    async clear() {
      // 先にメモリから消し、保存領域の削除に失敗しても、この起動のあいだは使わない
      cache = { accessToken: null };
      await SecureStore.deleteItemAsync(TOKEN_KEYS.accessToken, OPTIONS);
    },
  };
}

import type { Tokens, TokenStore } from '@cloop/api';
import * as SecureStore from 'expo-secure-store';

/** 保存のキー（端末の安全な保存領域の中で、このアプリだけが読める）。 */
export const TOKEN_KEYS = {
  accessToken: 'cloop.accessToken',
  refreshToken: 'cloop.refreshToken',
} as const;

/**
 * 保存の設定。端末のロックを最初に解除したあとは読めるようにし（バックグラウンドからの取り直しのため）、
 * 別の端末へのバックアップ・移行には含めない。
 */
const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

/**
 * JWT とリフレッシュトークンを、端末の安全な保存領域（iOS の Keychain・Android の Keystore）に持つ（#28）。
 * 読むたびに保存領域を開かないよう、読んだ値はメモリにも持つ。
 */
export function createSecureTokenStore(): TokenStore {
  let cache: { accessToken: string | null; refreshToken: string | null } | null = null;

  const load = async () => {
    cache ??= {
      accessToken: await SecureStore.getItemAsync(TOKEN_KEYS.accessToken, OPTIONS),
      refreshToken: await SecureStore.getItemAsync(TOKEN_KEYS.refreshToken, OPTIONS),
    };
    return cache;
  };

  return {
    getAccessToken: async () => (await load()).accessToken,
    getRefreshToken: async () => (await load()).refreshToken,
    async save(tokens: Tokens) {
      await SecureStore.setItemAsync(TOKEN_KEYS.accessToken, tokens.accessToken, OPTIONS);
      if (tokens.refreshToken) {
        await SecureStore.setItemAsync(TOKEN_KEYS.refreshToken, tokens.refreshToken, OPTIONS);
      } else {
        await SecureStore.deleteItemAsync(TOKEN_KEYS.refreshToken, OPTIONS);
      }
      cache = { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken };
    },
    async clear() {
      // 先にメモリから消し、保存領域の削除に失敗しても、この起動のあいだは使わない
      cache = { accessToken: null, refreshToken: null };
      await SecureStore.deleteItemAsync(TOKEN_KEYS.accessToken, OPTIONS);
      await SecureStore.deleteItemAsync(TOKEN_KEYS.refreshToken, OPTIONS);
    },
  };
}

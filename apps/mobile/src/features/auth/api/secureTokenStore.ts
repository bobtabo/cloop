/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Credentials, TokenStore } from '@cloop/api';
import * as SecureStore from 'expo-secure-store';

/** 保存のキー（端末の安全な保存領域の中で、このアプリだけが読める）。 */
export const TOKEN_KEYS = {
  /** ユーザー ID と JWT の組（JSON、組で保存し、片方だけが残らないようにする）。 */
  credentials: 'cloop.credentials',
} as const;

/**
 * 保存の設定。
 * 端末のロックを最初に解除したあとは読めるようにし（バックグラウンドからの通信のため）、
 * 別の端末へのバックアップ・移行には含めない。
 */
const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

/**
 * 保存した値を、ユーザー ID と JWT の組に戻します。
 *
 * @param raw - 保存した値
 * @returns 組。
 * 形が違えば null
 */
function parse(raw: string | null): Credentials | null {
  if (raw === null) return null;
  try {
    const value = JSON.parse(raw) as Partial<Credentials>;
    return Number.isSafeInteger(value.userId) && typeof value.accessToken === 'string' && value.accessToken
      ? { userId: value.userId!, accessToken: value.accessToken }
      : null;
  } catch {
    return null;
  }
}

/**
 * ログインで受け取ったユーザー ID と JWT を、端末の安全な保存領域（iOS の Keychain・Android の Keystore）に持つ保存先を作ります（#28）。
 * 読むたびに保存領域を開かないよう、読んだ値はメモリにも持ちます。
 *
 * @returns トークンの保存先
 */
export function createSecureTokenStore(): TokenStore {
  let cache: { credentials: Credentials | null } | null = null;

  /**
   * 端末に保存した認証情報を読み込みます（読み込んだら覚えておきます）。
   *
   * @returns 読み込んだ認証情報
   */
  const load = async () => {
    cache ??= { credentials: parse(await SecureStore.getItemAsync(TOKEN_KEYS.credentials, OPTIONS)) };
    return cache;
  };

  return {
    /**
     * 保存した認証情報を返します。
     *
     * @returns 認証情報（なければ null）
     */
    get: async () => (await load()).credentials,
    async save(credentials: Credentials) {
      await SecureStore.setItemAsync(TOKEN_KEYS.credentials, JSON.stringify(credentials), OPTIONS);
      cache = { credentials };
    },
    async clear() {
      // 先にメモリから消し、保存領域の削除に失敗しても、この起動のあいだは使わない
      cache = { credentials: null };
      await SecureStore.deleteItemAsync(TOKEN_KEYS.credentials, OPTIONS);
    },
  };
}

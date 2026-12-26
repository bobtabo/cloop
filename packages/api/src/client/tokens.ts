/**
 * スマホアプリの JWT の保存先。保存先はアプリごとに違うため、API クライアントからは差し替えられるようにする。
 * - スマホアプリ：端末の安全な保存領域（iOS の Keychain・Android の Keystore）に保存する
 * - Web アプリ：JWT は HttpOnly のクッキーで持つため、使わない
 */
export interface TokenStore {
  getAccessToken(): string | null | Promise<string | null>;
  save(accessToken: string): void | Promise<void>;
  clear(): void | Promise<void>;
}

/** メモリだけに持つ保存先（テスト用）。 */
export function createMemoryTokenStore(initial: { accessToken?: string } = {}): TokenStore {
  let accessToken = initial.accessToken ?? null;
  return {
    getAccessToken: () => accessToken,
    save: (token) => {
      accessToken = token;
    },
    clear: () => {
      accessToken = null;
    },
  };
}

/** JWT とリフレッシュトークンの組（`POST /auth/refresh` の応答）。 */
export type Tokens = {
  accessToken: string;
  /** スマホアプリだけが持つ。Web アプリはクッキーで持つため null（#28）。 */
  refreshToken: string | null;
};

/**
 * トークンの保存先（#28）。保存先はアプリごとに違うため、API クライアントからは差し替えられるようにする。
 * - スマホアプリ：端末の安全な保存領域（iOS の Keychain・Android の Keystore）に JWT とリフレッシュトークンを保存する
 * - Web アプリ：JWT はメモリだけに持つ。リフレッシュトークンは HttpOnly のクッキーのため、ここでは持たない
 */
export interface TokenStore {
  getAccessToken(): string | null | Promise<string | null>;
  getRefreshToken(): string | null | Promise<string | null>;
  save(tokens: Tokens): void | Promise<void>;
  clear(): void | Promise<void>;
}

/** メモリだけに持つ保存先（Web アプリの JWT、テスト用）。 */
export function createMemoryTokenStore(initial: Partial<Tokens> = {}): TokenStore {
  let accessToken = initial.accessToken ?? null;
  let refreshToken = initial.refreshToken ?? null;
  return {
    getAccessToken: () => accessToken,
    getRefreshToken: () => refreshToken,
    save: (tokens) => {
      accessToken = tokens.accessToken;
      refreshToken = tokens.refreshToken;
    },
    clear: () => {
      accessToken = null;
      refreshToken = null;
    },
  };
}

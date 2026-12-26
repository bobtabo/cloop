/** スマホアプリが API に送る、ログインで受け取ったユーザー ID と JWT の組。 */
export type Credentials = {
  userId: number;
  accessToken: string;
};

/**
 * スマホアプリのユーザー ID と JWT の保存先。保存先はアプリごとに違うため、API クライアントからは差し替えられるようにする。
 * - スマホアプリ：端末の安全な保存領域（iOS の Keychain・Android の Keystore）に保存する
 * - Web アプリ：HttpOnly のクッキーで持つため、使わない
 */
export interface TokenStore {
  /** 保存した組（片方でも無ければ null）。 */
  get(): Credentials | null | Promise<Credentials | null>;
  save(credentials: Credentials): void | Promise<void>;
  clear(): void | Promise<void>;
}

/** メモリだけに持つ保存先（テスト用）。 */
export function createMemoryTokenStore(initial: Credentials | null = null): TokenStore {
  let credentials = initial;
  return {
    get: () => credentials,
    save: (next) => {
      credentials = next;
    },
    clear: () => {
      credentials = null;
    },
  };
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/** スマホアプリが API に送る、ログインで受け取ったユーザー ID と JWT の組。 */
export type Credentials = {
  userId: number;
  accessToken: string;
};

/**
 * スマホアプリのユーザー ID と JWT の保存先のインターフェースです。
 * 保存先はアプリごとに違うため、API クライアントからは差し替えられるようにします。
 * - スマホアプリ：端末の安全な保存領域（iOS の Keychain・Android の Keystore）に保存します
 * - Web アプリ：HttpOnly のクッキーで持つため、使いません
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface TokenStore {
  /**
   * 保存した組を返します。
   *
   * @returns ユーザー ID と JWT の組。
   * 片方でも無ければ null
   */
  get(): Credentials | null | Promise<Credentials | null>;
  /**
   * ユーザー ID と JWT の組を保存します。
   *
   * @param credentials - ユーザー ID と JWT の組
   */
  save(credentials: Credentials): void | Promise<void>;
  /**
   * 保存した組を消します。
   */
  clear(): void | Promise<void>;
}

/**
 * メモリだけに持つ保存先を作ります（テスト用）。
 *
 * @param initial - 最初に持つ組
 * @returns トークンの保存先
 */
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

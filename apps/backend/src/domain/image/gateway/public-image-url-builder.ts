/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 公開の場所（`public/`）の画像を、誰でも見られる URL にするインターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface PublicImageUrlBuilder {
  /**
   * 公開の場所の画像の URL を返します。
   *
   * @param key - 公開の場所のキー（`public/` から始まる）
   * @returns 画像の URL
   */
  url(key: string): Promise<string>;
}

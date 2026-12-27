/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 画像の中身が受け付けられない（JPEG でない・壊れている）エラーのクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class InvalidImageError extends Error {
  /**
   * コンストラクタです。
   *
   * @param message - エラーの説明
   */
  constructor(message: string) {
    super(message);
    this.name = 'InvalidImageError';
  }
}

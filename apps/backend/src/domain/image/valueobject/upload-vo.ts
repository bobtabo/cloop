/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 一時領域へのアップロードの受け付け（画像のキーと、アップロードする署名付き URL（POST））の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UploadVo {
  /**
   * コンストラクタです。
   *
   * @param imageKey - 画像のキー
   * @param url - 署名付き URL
   * @param fields - 送るフォームの項目
   * @param expiresAt - 有効期限
   */
  constructor(
    readonly imageKey: string,
    readonly url: string,
    /** フォームに含める項目（署名・ポリシーなど）。 */
    readonly fields: Record<string, string>,
    readonly expiresAt: Date,
  ) {}
}

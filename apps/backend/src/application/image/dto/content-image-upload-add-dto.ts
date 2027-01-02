/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * コンテンツの本文の画像のアップロードの受け付けの入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ContentImageUploadAddDto {
  /**
   * コンストラクタです。
   *
   * @param accountId - ログイン状態の管理サイトのアカウントの ID
   * @param contentTypes - 画像ごとの形式
   */
  constructor(
    readonly accountId: number,
    /** アップロードする画像ごとの形式（Content-Type）。 */
    readonly contentTypes: readonly string[],
  ) {}
}

/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * アップロードの受け付けの入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ImageUploadAddDto {
  /**
   * コンストラクタです。
   *
   * @param userId - ユーザー ID
   * @param contentTypes - 画像ごとの形式
   */
  constructor(
    readonly userId: number,
    /** アップロードする画像ごとの形式（Content-Type）。 */
    readonly contentTypes: readonly string[],
  ) {}
}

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
  /** ログイン状態の管理サイトのアカウントの ID。 */
  accountId = 0;
  /** アップロードする画像（形式）。 */
  files: { content_type: string }[] = [];
}
